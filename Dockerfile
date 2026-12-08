# Don't Be Michael in a browser: the Electron app on a virtual X display,
# served by noVNC on port 6080. Built by Coolify (GitHub Apps).
# Linux isn't an official target upstream; this runs the unpackaged build.

FROM node:20-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 build-essential \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY tools ./tools
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-bookworm-slim
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      # electron runtime
      libgtk-3-0 libnss3 libasound2 libgbm1 libxss1 libxtst6 libatk-bridge2.0-0 libdrm2 \
      libxkbcommon0 libxshmfence1 libsecret-1-0 libnotify4 libuuid1 xdg-utils \
      # display + browser access
      tigervnc-standalone-server openbox novnc websockify x11-xserver-utils \
      # OS keyring for safeStorage (mailbox passwords)
      dbus-x11 gnome-keyring \
      # what agents and the Claude installer use
      git curl ca-certificates ripgrep procps less openssh-client tini \
      fonts-dejavu fonts-liberation fonts-noto-color-emoji locales \
    && sed -i 's/^# *en_US.UTF-8/en_US.UTF-8/' /etc/locale.gen && locale-gen \
    && rm -rf /var/lib/apt/lists/*
ENV LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8

# node image already has uid 1000 "node"; rename it to "office"
RUN usermod -l office -d /home/office -m node && groupmod -n office node
COPY --from=build --chown=office:office /app /app
COPY coolify/start.sh /usr/local/bin/start-office
COPY coolify/index.html /usr/share/novnc/index.html
RUN chmod 755 /usr/local/bin/start-office

USER office
WORKDIR /home/office
VOLUME /home/office
EXPOSE 6080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
  CMD curl -fs http://127.0.0.1:6080/vnc.html >/dev/null || exit 1
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["/usr/local/bin/start-office"]
