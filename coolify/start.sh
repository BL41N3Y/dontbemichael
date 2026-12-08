#!/bin/bash
# Starts the virtual display, window manager, keyring, noVNC and the app.
set -u
export HOME=/home/office DISPLAY=:1
export PATH="$HOME/.local/bin:$PATH"
GEOMETRY="${SCREEN_GEOMETRY:-1600x1000}"

mkdir -p "$HOME/.local/bin" "$HOME/.vnc"
rm -f /tmp/.X1-lock /tmp/.X11-unix/X1

# VNC listens on localhost only and has no password: the only way in is
# noVNC on :6080, which sits behind Traefik basic auth.
Xvnc :1 -geometry "$GEOMETRY" -depth 24 -localhost -SecurityTypes None \
     -AlwaysShared -AcceptSetDesktopSize=1 -rfbport 5901 &
for _ in $(seq 50); do [ -S /tmp/.X11-unix/X1 ] && break; sleep 0.2; done

openbox &
websockify --web /usr/share/novnc 6080 localhost:5901 &

# Session bus + unlocked keyring so Electron's safeStorage can encrypt secrets.
eval "$(dbus-launch --sh-syntax)"
export DBUS_SESSION_BUS_ADDRESS
if [ -n "${KEYRING_PASSWORD:-}" ]; then
  eval "$(printf '%s' "$KEYRING_PASSWORD" | gnome-keyring-daemon --replace --unlock --components=secrets)"
  export GNOME_KEYRING_CONTROL
fi
unset KEYRING_PASSWORD

# --no-sandbox: Docker's seccomp profile blocks the user namespaces Chromium's
# sandbox needs; the container is the isolation boundary instead.
# Keep the app running: if it quits or crashes, start it again.
cd /app
while true; do
  ./node_modules/.bin/electron . --no-sandbox --password-store=gnome-libsecret --disable-gpu ${ELECTRON_EXTRA_FLAGS:-}
  echo "app exited ($?); restarting in 3s"
  sleep 3
done
