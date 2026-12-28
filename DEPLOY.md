# Deploy di Versalia

```
visitatore → HTTPS → server A (Nginx Proxy Manager) → HTTP 8090 → server B (sito)
```

- **Server A:** Nginx Proxy Manager (NPM) in Docker
- **Server B:** ospita il sito in Docker, nel container `versalia`
- A e B sono sulla stessa rete interna

Non serve installare nginx su B: è già nel container. Negli esempi sostituisci `10.0.0.20` con l'IP interno di B e `versalia.example.com` con il tuo dominio. I comandi sono per Debian/Ubuntu.

## 1. Rete

- **IP di B fisso:** IP statico o prenotazione DHCP sul router. Se cambia, il sito smette di funzionare.
- **Router:** inoltra le porte 80 e 443 solo verso A. Non aprire la 8090 verso internet.
- **DNS:** punta il dominio all'IP pubblico da cui si raggiunge A.

Per trovare l'IP interno di B, esegui su B:

```bash
hostname -I
```

Di solito inizia con `192.168.` o `10.`. Gli indirizzi `172.17.` e simili in genere sono di Docker.

## 2. Server B: avvia il sito

Controlla che la porta sia libera (se non compare nessuna riga, lo è):

```bash
sudo ss -ltnpH 'sport = :8090'
```

Incolla il blocco cambiando solo l'IP nella prima riga:

```bash
IP_B=10.0.0.20

sudo apt update && sudo apt install -y git
sudo git clone https://github.com/sidussoftware/versalia /opt/versalia
cd /opt/versalia
echo "VERSALIA_IP=$IP_B" | sudo tee .env
sudo docker compose up -d
sleep 2; curl -I http://$IP_B:8090
```

Alla fine deve comparire `200 OK`.

Il file `.env` resta solo su B: git lo ignora.

Non togliere l'IP da `ports` in `compose.yaml`: senza, Docker pubblica la porta su tutte le interfacce, e di solito `ufw` non la blocca.

## 3. Server A: verifica il collegamento

```bash
curl -I http://10.0.0.20:8090
```

Deve comparire `200 OK`. Se non risponde, controlla la rete tra A e B prima di continuare.

## 4. Nginx Proxy Manager

**Hosts → Proxy Hosts → Add Proxy Host**

Scheda **Details**:

| Campo | Valore |
|---|---|
| Domain Names | `versalia.example.com` |
| Scheme | `http` |
| Forward Hostname / IP | `10.0.0.20` |
| Forward Port | `8090` |
| Cache Assets | disattivato |
| Block Common Exploits | attivato |
| Websockets Support | disattivato |

Scheda **SSL**:

- **SSL Certificate**: richiedi un nuovo certificato
- **Force SSL**: attivato
- **HTTP/2 Support**: attivato
- Accetta i termini di Let's Encrypt, se richiesto, e salva

I nomi dei campi possono variare leggermente secondo la versione. Non serve certbot.

## 5. Verifica finale

- [ ] `https://versalia.example.com` si apre senza avvisi
- [ ] `http://` porta a `https://`
- [ ] **Copia** mostra "Testo copiato." (funziona solo in HTTPS)
- [ ] Lingua e tema restano dopo aver ricaricato la pagina

## Aggiornare

**Il sito:** su B. Non serve riavviare nulla.

```bash
cd /opt/versalia && sudo git pull
```

Se è cambiato `nginx.conf`, esegui anche `sudo docker compose up -d --force-recreate`.

**nginx nel container:**

```bash
cd /opt/versalia && sudo docker compose pull && sudo docker compose up -d
```

## Problemi comuni

Log del sito, su B: `sudo docker logs versalia`

| Problema | Causa probabile |
|---|---|
| 502 Bad Gateway | A non raggiunge B: controlla IP, porta e che il container sia avviato (`sudo docker ps` su B). In NPM non usare `localhost`. |
| `cannot assign requested address` | L'IP in `.env` non è quello di B |
| `port is already allocated` o `address already in use` | Porta occupata: scegline un'altra e cambiala in `compose.yaml` e in NPM |
| Nome del container già in uso | `sudo docker rm -f versalia`, poi ripeti l'avvio |
| Certificato non rilasciato | DNS non ancora aggiornato o porta 80 non inoltrata verso A |
| 403 Forbidden | I file in `/opt/versalia/site` non sono leggibili: `sudo chmod -R a+rX /opt/versalia/site` |
| **Copia** non funziona | Il sito è aperto in HTTP invece che in HTTPS |

## Rimuovere il sito

Elimina prima il proxy host in NPM, poi su B:

```bash
cd /opt/versalia && sudo docker compose down
```

I file restano in `/opt/versalia`.
