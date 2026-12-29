# Deploying Versalia

```
visitor → HTTPS → server A (Nginx Proxy Manager) → HTTP 8090 → server B (site)
```

- **Server A:** Nginx Proxy Manager (NPM) in Docker
- **Server B:** hosts the site in Docker, in the `versalia` container
- A and B are on the same internal network

There is no need to install nginx on B: it is already in the container. In the examples, replace `10.0.0.20` with B's internal IP and `versalia.example.com` with your domain. The commands are for Debian/Ubuntu.

## 1. Network

- **Fixed IP for B:** use a static IP or a DHCP reservation on the router. If the IP changes, the site stops working.
- **Router:** forward ports 80 and 443 to A only. Do not open 8090 to the internet.
- **DNS:** point the domain to the public IP that reaches A.

To find B's internal IP, run this on B:

```bash
hostname -I
```

It usually starts with `192.168.` or `10.`. Addresses like `172.17.` generally belong to Docker.

## 2. Server B: start the site

Check that the port is free (no output means it is):

```bash
sudo ss -ltnpH 'sport = :8090'
```

Paste this block, changing only the IP on the first line:

```bash
IP_B=10.0.0.20

sudo apt update && sudo apt install -y git
sudo git clone https://github.com/sidussoftware/versalia /opt/versalia
cd /opt/versalia
echo "VERSALIA_IP=$IP_B" | sudo tee .env
sudo docker compose up -d
sleep 2; curl -I http://$IP_B:8090
```

It should end with `200 OK`.

The `echo` line creates `.env`, which is not in the repository: git ignores it, so your IP stays on B. You can also copy `.env.example` to `.env` and edit it.

To use another port, add `VERSALIA_PORT=8091` to `.env`, run `sudo docker compose up -d`, and use that port instead of 8090 in the steps below.

Do not remove the IP from `ports` in `compose.yaml`: without it, Docker publishes the port on every interface, and `ufw` usually does not block it.

## 3. Server A: check the connection

```bash
curl -I http://10.0.0.20:8090
```

It should return `200 OK`. If it does not respond, check the network between A and B before going on.

## 4. Nginx Proxy Manager

**Hosts → Proxy Hosts → Add Proxy Host**

**Details** tab:

| Field | Value |
|---|---|
| Domain Names | `versalia.example.com` |
| Scheme | `http` |
| Forward Hostname / IP | `10.0.0.20` |
| Forward Port | `8090` |
| Cache Assets | off |
| Block Common Exploits | on |
| Websockets Support | off |

**SSL** tab:

- **SSL Certificate**: request a new certificate
- **Force SSL**: on
- **HTTP/2 Support**: on
- Accept the Let's Encrypt terms if asked, then save

Field names may vary slightly between versions. Certbot is not needed.

## 5. Final check

- [ ] `https://versalia.example.com` opens without warnings
- [ ] `http://` redirects to `https://`
- [ ] The home page goes to your language, for example `/en/`
- [ ] **Copy** shows "Text copied." (it only works over HTTPS)
- [ ] Language and theme are kept after reloading the page

## Search engines

Each language has its own address (`/it/`, `/en/`, `/es/`, `/fr/`, `/de/`). nginx fills in your domain, so there is nothing to configure. To check, this should list your domain and not `SITE_HOST`:

```bash
curl -s https://versalia.example.com/en/ | grep hreflang
```

To get listed sooner, add the site to [Google Search Console](https://search.google.com/search-console) and request indexing of the five pages.

## Updating

**The site**, on B. Nothing needs restarting:

```bash
cd /opt/versalia && sudo git pull
```

If `nginx.conf` changed, also run `sudo docker compose up -d --force-recreate`.

**nginx in the container:**

```bash
cd /opt/versalia && sudo docker compose pull && sudo docker compose up -d
```

## Automatic deploy (sidussoftware server)

This replaces sections 2 and "Updating" on a server that already has the `appsvc` user, `deploy.sh` and the SSH jump host. Every push to `main` runs `.github/workflows/deploy.yml`: tests, image on GHCR, then `deploy.sh` over SSH through the proxy. If the new version is not healthy within 180 seconds, `deploy.sh` puts the previous one back.

The deploy stays off until the `DEPLOY_HOST` variable exists, so set that one last.

1. **Deploy key:** create one for this project. Add the public key to `jump` on the proxy and to `appsvc` on the server.
2. **Server:** put three files in `/srv/apps/versalia`: the server's usual `deploy.sh`, `docker-compose.yml` and `.env`. The last two come from the `deploy/` folder, not from the root of the repository:

   ```bash
   sudo install -d -o appsvc -g appsvc /srv/apps/versalia
   cd /srv/apps/versalia
   REPO=https://raw.githubusercontent.com/sidussoftware/versalia/main/deploy
   sudo curl -fsSLo docker-compose.yml $REPO/docker-compose.yml
   sudo curl -fsSLo .env $REPO/.env.example
   sudo chown appsvc:appsvc docker-compose.yml .env
   ```

   In `.env`, set `PRIVATE_IP` and `APP_PORT`, and keep the empty `APP_TAG=` line. Copy `deploy.sh` here too, owned by `appsvc` and executable. Then check the service name:

   ```bash
   sudo env APP_TAG=test docker compose config --services
   ```

   It should print only `app`. There must be no `compose.yaml` in this folder: Docker would use it instead of `docker-compose.yml`.
3. **Registry:** `appsvc` must be logged in to `ghcr.io` with a token that can read packages.
4. **GitHub**, *Settings → Secrets and variables → Actions*:
   - secrets `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS` (host keys of the proxy and the server)
   - variables `DEPLOY_JUMP_HOST`, `DEPLOY_SSH_PORT` and, last, `DEPLOY_HOST` (private IP of the server)
5. **First deploy:** stop the old container if it uses the same port (`sudo docker compose down` in its folder), then *Actions → Deploy → Run workflow*.

To go back to an older version, open its run in *Actions → Deploy* and choose *Re-run all jobs* (possible for 30 days), or run `./deploy.sh <tag>` on the server with a tag from `.deploy-history`.

Changes to `deploy/docker-compose.yml` are not deployed: copy the file to the server by hand.

## Troubleshooting

Site errors, on B: `sudo docker logs versalia`. Visits are not recorded there: see the access logs in NPM.

| Problem | Likely cause |
|---|---|
| 502 Bad Gateway | A cannot reach B: check the IP, the port and that the container is running (`sudo docker ps` on B). Do not use `localhost` in NPM. |
| `cannot assign requested address` | The IP in `.env` is not B's |
| `port is already allocated` or `address already in use` | The port is taken: choose another, set `VERSALIA_PORT` in `.env`, run `sudo docker compose up -d` and change it in NPM |
| `no such service: app` (automatic deploy) | `/srv/apps/versalia` has the wrong Compose file, or a `compose.yaml` next to the right one: see step 2 of "Automatic deploy" |
| Container name already in use | `sudo docker rm -f versalia`, then start again |
| Certificate not issued | DNS not updated yet, or port 80 not forwarded to A |
| 403 Forbidden | The files in `/opt/versalia/site` are not readable: `sudo chmod -R a+rX /opt/versalia/site` |
| **Copy** does not work | The site is open over HTTP instead of HTTPS |

## Removing the site

Delete the proxy host in NPM first, then on B:

```bash
cd /opt/versalia && sudo docker compose down
```

The files stay in `/opt/versalia`.
