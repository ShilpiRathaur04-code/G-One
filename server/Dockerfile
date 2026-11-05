FROM node:22-bookworm-slim

WORKDIR /app

RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources \
    && apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates python3 python3-venv python3-pip \
    && update-ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:${PATH}"
ENV PYTHON_EXECUTABLE="/opt/venv/bin/python"
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY forecasting/requirements.txt ./forecasting/requirements.txt
RUN python -m pip install --no-cache-dir -r forecasting/requirements.txt

COPY . .

CMD ["npm", "start"]
