# Fetch container (SDD 4.9.2 steps 1-3, SIP 1.2).
# fetch.sh, common.sh and hold-lock.sh run here. They exec git, node, crane, flock, bash, grep, sed and sleep.
# Step 3 waits with flock on the shared og-cache volume (hold-lock.sh). This image does not run kubectl.
# Node.js 24 LTS, Debian slim, the same digest as the blog image (NFR-39).
FROM node:24-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530

# crane v0.22.1. fetch.sh runs `crane digest` and `crane config` against GHCR with no registry login.
ARG TARGETARCH

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl git util-linux \
 && case "$TARGETARCH" in \
      amd64) crane_arch=x86_64; crane_sum=0ab7a1d6932a213aed964ce97666c3077fe691c8606413674a8b3e0b9ec4cda0 ;; \
      arm64) crane_arch=arm64; crane_sum=898c0cff975f898a33e8c4580bdafb0e7c02c7faa33374e946762f97c4ab7110 ;; \
      *) echo "unsupported architecture: $TARGETARCH" >&2; exit 1 ;; \
    esac \
 && curl -fsSL -o /tmp/crane.tar.gz "https://github.com/google/go-containerregistry/releases/download/v0.22.1/go-containerregistry_Linux_${crane_arch}.tar.gz" \
 && echo "${crane_sum}  /tmp/crane.tar.gz" | sha256sum -c - \
 && tar -xzf /tmp/crane.tar.gz -C /usr/local/bin crane \
 && rm /tmp/crane.tar.gz \
 && apt-get purge -y curl \
 && rm -rf /var/lib/apt/lists/* \
 && command -v bash \
 && command -v git \
 && command -v node \
 && command -v crane \
 && command -v flock \
 && command -v grep \
 && command -v sed \
 && command -v sleep \
 && crane version

USER node
WORKDIR /tmp
