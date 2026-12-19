FROM alpine:latest

RUN apk update && apk add --no-cache \
    bash \
    musl-dev \
    linux-headers \
    python3 \
    py3-pip \
    gcc \
    python3-dev \
    php \
    php-json \
    && ln -sf /usr/bin/python3 /usr/bin/python

RUN pip3 install --break-system-packages requests packaging psutil

WORKDIR /app
COPY . /app

ENV PORT=10000
EXPOSE 10000

CMD ["python", "seeker.py"]
