#!/usr/bin/env bash
# Operator command (FR-141, SDD 4.9.2). Creates one Job from the suspended blog-build
# CronJob and follows its log. There is no deadline on that follow: stopping a build
# that is still running would hide whether it pushed. A Pod that never starts is bounded
# by the Job's activeDeadlineSeconds, which the manifest sets.
# After the Job is Complete, wait until the blog Application is Healthy on the new tag.
# The limit is 15 minutes from Complete (SDD 4.9.2). Past that, print the Application
# and the Deployment image and exit non-zero. The site keeps the previous Pods.
set -euo pipefail

ns=${BUILD_NAMESPACE:-kibotos-blog-build}
app_ns=${APP_NAMESPACE:-kibotos-blog}
argo_ns=${ARGO_NAMESPACE:-argocd}
app=${ARGO_APP:-kibotos-blog}
deploy=${BLOG_DEPLOYMENT:-kibotos-blog}
name="blog-build-$(date -u +%Y%m%d%H%M%S)"

kubectl -n "$ns" create job --from=cronjob/blog-build "$name"

while true; do
  kubectl -n "$ns" logs -f --all-containers "job/$name" || true
  complete=$(kubectl -n "$ns" get job "$name" -o jsonpath='{.status.conditions[?(@.type=="Complete")].status}')
  failed=$(kubectl -n "$ns" get job "$name" -o jsonpath='{.status.conditions[?(@.type=="Failed")].status}')
  if [[ "$complete" == "True" || "$failed" == "True" ]]; then
    break
  fi
  sleep 2
done

logs=$(kubectl -n "$ns" logs --all-containers "job/$name")
printf '%s\n' "$logs"

if [[ "$failed" == "True" ]]; then
  exit 1
fi
if printf '%s\n' "$logs" | grep -q 'nothing changed'; then
  exit 0
fi

# kubectl prefixes a line with the container name when the Pod has more than one.
tag=$(printf '%s\n' "$logs" | grep -oE 'tag: [0-9a-f]{7}-[0-9a-f]{7}' | tail -n 1 | awk '{print $2}')
if [[ -z "${tag:-}" ]]; then
  echo "job log has no tag" >&2
  exit 1
fi

start=$(date +%s)
while true; do
  now=$(date +%s)
  health=$(kubectl -n "$argo_ns" get application "$app" -o jsonpath='{.status.health.status}')
  sync=$(kubectl -n "$argo_ns" get application "$app" -o jsonpath='{.status.sync.status}')
  image=$(kubectl -n "$app_ns" get deployment "$deploy" -o jsonpath='{.spec.template.spec.containers[0].image}')
  if [[ "$health" == "Healthy" && "$image" == *":$tag" ]]; then
    echo "healthy after $((now - start))s"
    exit 0
  fi
  if (( now - start >= 900 )); then
    echo "application health: ${health:-unknown}"
    echo "application sync: ${sync:-unknown}"
    echo "deployment image: ${image:-unknown}"
    exit 1
  fi
  sleep 5
done
