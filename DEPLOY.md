# Deploying Versalia

```
visitor → HTTPS → server A (Nginx Proxy Manager) → HTTP 8090 → server B (site)
```

- **Server A:** Nginx Proxy Manager (NPM) in Docker
- **Server B:** runs the Versalia image in Docker
- A and B are on the same internal network

Everything is inside the image `ghcr.io/sidussoftware/versalia` (for x86-64 servers): B needs only Docker and two small files. In the examples, replace `10.0.0.20` with B's internal IP and `versalia.example.com` with your domain.

Run the `docker` commands as the user that runs Docker on B: with `sudo` if Docker belongs to root. Where Docker is rootless and belongs to `appsvc`, `sudo docker` does not see the site. First open a shell as that user:

```bash
sudo machinectl shell appsvc@
```

## Network

- **Fixed IP for B:** use a static IP or a DHCP reservation on the router. If the IP changes, the site stops working.
- **Router:** forward ports 80 and 443 to A only. Do not open 8090 to the internet.
- **DNS:** point the domain to the public IP that reaches A.

To find B's internal IP, run this on B:

```bash
hostname -I
```

It usually starts with `192.168.` or `10.`. Addresses like `172.17.` generally belong to Docker.

## Install

On B, in an empty folder such as `/srv/apps/versalia`, download the Compose file:

```bash
curl -fsSLO https://raw.githubusercontent.com/sidussoftware/versalia/main/compose.yaml
```

Write B's internal IP in `.env`:

```bash
echo "VERSALIA_IP=10.0.0.20" > .env
```

Start the site. The command ends when the site is ready:

```bash
docker compose up -d --wait
```

Now [connect the domain](#connect-the-domain). If port 8090 is taken, add a line such as `VERSALIA_PORT=8091` to `.env` and use that port in the other steps.

Do not remove the IP from `ports` in `compose.yaml`: without it, Docker publishes the port on every interface, and `ufw` usually does not block it.

## Update

In the same folder:

```bash
docker compose pull && docker compose up -d --wait
```

Every merge into `main` publishes a new image after the tests pass. Nothing reaches B until you run this command.

## Go back to an older version

Add the full commit id of that version to `.env`, then run `docker compose up -d --wait`:

```
VERSALIA_TAG=43fbf5a295f1716a18ef8769c3267bab6faae7b6
```

The ids are in the [list of commits](https://github.com/sidussoftware/versalia/commits/main). Remove the line to follow the newest version again.

## Remove

Delete the proxy host in NPM first, then on B, in the same folder:

```bash
docker compose down
```

## Connect the domain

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

Site errors, on B: `docker compose logs`, in the folder of `compose.yaml`. Visits are not recorded there: see the access logs in NPM.

| Problem | Likely cause |
|---|---|
| 502 Bad Gateway | A cannot reach B: check the IP, the port and that the container is running (`docker compose ps` on B). Do not use `localhost` in NPM. |
| `denied` or `unauthorized` while pulling the image | The image is not public: see [One-time steps](#one-time-steps-for-sidussoftware) |
| `cannot assign requested address` | The IP in `.env` is not B's |
| `port is already allocated` or `address already in use` | The port is taken, maybe by the old version of the site: stop that, or choose another port in `.env` and change it in NPM |
| 403 or 404 on every page after `git pull` in `/opt/versalia` | The old setup no longer works with the new files: see [Moving from the old setups](#moving-from-the-old-setups) |
| Certificate not issued | DNS not updated yet, or port 80 not forwarded to A |
| **Copy** does not work | The site is open over HTTP: turn on **Force SSL** in NPM |

## Moving from the old setups

Until January 2027 the site was installed in one of two ways. The address and port stay the same, so nothing changes in NPM. The site is offline for a few seconds. Download the new image first, to keep that short:

```bash
docker pull ghcr.io/sidussoftware/versalia:latest
```

**If you use a clone in `/opt/versalia`,** do not run `git pull` there: it removes the files that the running site serves, and visitors get a 403 or 404 error. If you already did, the steps are the same.

1. In `/opt/versalia`, run `docker compose down`.
2. [Install](#install) the site in a new folder.
3. Delete `/opt/versalia` when the new site works.

**If you use the automatic deploy in `/srv/apps/versalia`,** work in that folder:

1. Write down the values of `PRIVATE_IP` and `APP_PORT` in `.env`.
2. Run `docker compose down`.
3. Delete `docker-compose.yml`, `deploy.sh`, `.deploy-history` and `.env`.
4. [Install](#install) in the same folder. In the new `.env`, `VERSALIA_IP` takes the value of `PRIVATE_IP`, and `VERSALIA_PORT` that of `APP_PORT`.

### One-time steps for sidussoftware

1. **Make the image public:** on GitHub, open the `versalia` package of the organization, then *Package settings → Change visibility → Public*. Until then, every server needs a login to `ghcr.io`.
2. **Move the server** as above.
3. **Remove the old access:** delete the `DEPLOY_*` secrets and variables in *Settings → Secrets and variables → Actions*, and remove the project's deploy key from the `jump` user on A and from `appsvc` on B.
