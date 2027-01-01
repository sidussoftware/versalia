# Deploying Versalia

```
visitor → HTTPS → server A (Nginx Proxy Manager) → HTTP 8090 → server B (site)
```

- **Server A:** Nginx Proxy Manager (NPM) in Docker
- **Server B:** hosts the site in Docker
- A and B are on the same internal network

There is no need to install nginx on B: it is already in the container. In the examples, replace `10.0.0.20` with B's internal IP and `versalia.example.com` with your domain. The commands are for Debian/Ubuntu.

## Choose how to install

| | Option A: manual | Option B: automatic from GitHub |
|---|---|---|
| Good for | Hosting your own copy | The sidussoftware server |
| To update | Run `git pull` on B | Push to `main` |
| Folder on B | `/opt/versalia`, a clone of this repository | `/srv/apps/versalia`, only three files |
| Compose file | `compose.yaml` | `deploy/docker-compose.yml` |
| Settings | `.env.example` | `deploy/.env.example` |

Use one option only, and do not mix their files. Either way, the order is: [network](#network), your option ([A](#option-a-manual) or [B](#option-b-automatic-from-github)), then [the domain](#connect-the-domain).

## Network

- **Fixed IP for B:** use a static IP or a DHCP reservation on the router. If the IP changes, the site stops working.
- **Router:** forward ports 80 and 443 to A only. Do not open 8090 to the internet.
- **DNS:** point the domain to the public IP that reaches A.

To find B's internal IP, run this on B:

```bash
hostname -I
```

It usually starts with `192.168.` or `10.`. Addresses like `172.17.` generally belong to Docker.

Check that the port is free (no output means it is):

```bash
sudo ss -ltnpH 'sport = :8090'
```

## Option A: manual

### Install

Paste this block on B, changing only the IP on the first line:

```bash
IP_B=10.0.0.20

sudo apt update && sudo apt install -y git
sudo git clone https://github.com/sidussoftware/versalia /opt/versalia
cd /opt/versalia
echo "VERSALIA_IP=$IP_B" | sudo tee .env
sudo docker compose up -d
sleep 2; curl -I http://$IP_B:8090
```

It should end with `200 OK`. Now [connect the domain](#connect-the-domain).

The `echo` line creates `.env`, which is not in the repository: git ignores it, so your IP stays on B. You can also copy `.env.example` to `.env` and edit it.

To use another port, add `VERSALIA_PORT=8091` to `.env`, run `sudo docker compose up -d`, and use that port instead of 8090 in the other steps.

Do not remove the IP from `ports` in `compose.yaml`: without it, Docker publishes the port on every interface, and `ufw` usually does not block it.

### Update

**The site.** Nothing needs restarting:

```bash
cd /opt/versalia && sudo git pull
```

If `nginx.conf` or `compose.yaml` changed, also run `sudo docker compose up -d --force-recreate`.

**nginx in the container:**

```bash
cd /opt/versalia && sudo docker compose pull && sudo docker compose up -d
```

### Remove

Delete the proxy host in NPM first, then on B:

```bash
cd /opt/versalia && sudo docker compose down
```

The files stay in `/opt/versalia`.

## Option B: automatic from GitHub

Every push to `main` runs `.github/workflows/deploy.yml`: tests, image on GHCR, then `deploy.sh` on B over SSH, through A. If the new version is not healthy within 180 seconds, `deploy.sh` puts the previous one back. The first deploy has no previous version to go back to.

This needs a server that already has the `appsvc` user, `deploy.sh` and the SSH jump host. They are not in this repository.

Docker on that server is rootless and belongs to `appsvc`, so `sudo docker` does not see the site. For the steps marked "as `appsvc`", first open a shell as that user (`exit` closes it):

```bash
sudo machinectl shell appsvc@
```

### Install

1. **Deploy key:** create a key without a passphrase for this project. Add the public key to the `jump` user on A and to `appsvc` on B.

2. **Folder on B:** do not clone the repository here. The folder holds only `deploy.sh`, `docker-compose.yml` and `.env`:

   ```bash
   sudo install -d -o appsvc -g appsvc /srv/apps/versalia
   cd /srv/apps/versalia
   REPO=https://raw.githubusercontent.com/sidussoftware/versalia/main/deploy
   sudo curl -fsSLo docker-compose.yml $REPO/docker-compose.yml
   sudo curl -fsSLo .env $REPO/.env.example
   sudo chown appsvc:appsvc docker-compose.yml .env
   ```

   In `.env`, set `PRIVATE_IP` and `APP_PORT`, and keep the empty `APP_TAG=` line. Copy the server's usual `deploy.sh` here too, owned by `appsvc` and executable. Then check the service name:

   ```bash
   sudo env APP_TAG=test docker compose config --services
   ```

   It should print only `app`. There must be no `compose.yaml` in this folder: Docker would use it instead of `docker-compose.yml`.

3. **Registry:** if the image is not public, `appsvc` must be logged in to `ghcr.io` with a token that has the `read:packages` permission. As `appsvc`:

   ```bash
   docker login ghcr.io -u YOUR_GITHUB_USER
   ```

4. **Old container:** if option A was running on the same port, stop it with `cd /opt/versalia && sudo docker compose down`. The site is offline until the first deploy ends.

5. **GitHub**, *Settings → Secrets and variables → Actions*. The deploy stays off until `DEPLOY_HOST` exists, so set it last:

   | Type | Name | Value |
   |---|---|---|
   | Secret | `DEPLOY_SSH_KEY` | The whole private key |
   | Secret | `DEPLOY_KNOWN_HOSTS` | Host keys of A and B, see below |
   | Variable | `DEPLOY_JUMP_HOST` | Public IP of A |
   | Variable | `DEPLOY_SSH_PORT` | SSH port, the same on A and B (22 if not set) |
   | Variable | `DEPLOY_HOST` | Internal IP of B |

   `DEPLOY_KNOWN_HOSTS` has one line per server, with the same addresses as the variables. If the port is not 22, write the address in brackets, followed by the port:

   ```
   [203.0.113.10]:2222 ssh-ed25519 AAAA...
   [10.0.0.20]:2222 ssh-ed25519 AAAA...
   ```

   To read a server's key, run `cat /etc/ssh/ssh_host_ed25519_key.pub` on it.

6. **First deploy:** *Actions → Deploy → Run workflow*. The log should end with `Deploy OK`. Now [connect the domain](#connect-the-domain).

### Update

Push to `main`. Each deploy also builds the image on the current `nginx:alpine`.

Changes to `deploy/docker-compose.yml` are not deployed: copy the file to B by hand.

### Go back to an older version

Open its run in *Actions → Deploy* and choose *Re-run all jobs* (possible for 30 days), or, on B as `appsvc`, run `/srv/apps/versalia/deploy.sh <tag>` with a tag from `/srv/apps/versalia/.deploy-history`.

### Remove

Delete the `DEPLOY_HOST` variable on GitHub, or the next push will start the site again. Delete the proxy host in NPM, then on B, as `appsvc`:

```bash
cd /srv/apps/versalia && docker compose down
```

## Connect the domain

These steps are the same for both options.

### Check the connection

On server A:

```bash
curl -I http://10.0.0.20:8090
```

It should return `200 OK`. If it does not respond, check the network between A and B before going on.

### Nginx Proxy Manager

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

### Final check

- [ ] `https://versalia.example.com` opens without warnings
- [ ] `http://` redirects to `https://`
- [ ] The home page goes to your language, for example `/en/`
- [ ] **Copy** shows "Text copied." (it only works over HTTPS)
- [ ] Language and theme are kept after reloading the page

### Search engines

Each language has its own address (`/it/`, `/en/`, `/es/`, `/fr/`, `/de/`). nginx fills in your domain, so there is nothing to configure. To check, this should list your domain and not `SITE_HOST`:

```bash
curl -s https://versalia.example.com/en/ | grep hreflang
```

To get listed sooner, add the site to [Google Search Console](https://search.google.com/search-console) and request indexing of the five pages.

## Troubleshooting

Site errors, on B: `sudo docker logs versalia` (option A) or, as `appsvc`, `docker logs versalia-app-1` (option B). Visits are not recorded there: see the access logs in NPM.

### Both options

| Problem | Likely cause |
|---|---|
| 502 Bad Gateway | A cannot reach B: check the IP, the port and that the container is running (on B, `sudo docker ps` for option A, `docker ps` as `appsvc` for option B). Do not use `localhost` in NPM. |
| `cannot assign requested address` | The IP in `.env` is not B's |
| `port is already allocated` or `address already in use` | The port is taken: choose another in `.env` (`VERSALIA_PORT` for option A, `APP_PORT` for option B), start the site again and change the port in NPM |
| Certificate not issued | DNS not updated yet, or port 80 not forwarded to A |
| **Copy** does not work | The site is open over HTTP: turn on **Force SSL** in NPM |

### Option A

| Problem | Likely cause |
|---|---|
| Container name already in use | `sudo docker rm -f versalia`, then start again |
| 403 Forbidden | The files in `/opt/versalia/site` are not readable: `sudo chmod -R a+rX /opt/versalia/site` |

### Option B

| Problem in the *Deploy* log | Likely cause |
|---|---|
| `Host key verification failed` | `DEPLOY_KNOWN_HOSTS` has no valid line for A or B: check the address, the brackets and the port |
| `no deploy.sh in /srv/apps/versalia` | `deploy.sh` is missing from the folder on B |
| `no such service: app` | The folder on B has the wrong Compose file, or a `compose.yaml` next to the right one |
| `denied` or `unauthorized` while pulling the image | `appsvc` is not logged in to `ghcr.io` |
