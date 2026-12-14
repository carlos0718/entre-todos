#!/bin/sh
# Publica en AWS la función y el espacio de fotos y videos. Uso: ./scripts/deploy-files.sh https://entre-todos.amplify.app
# Hace falta haber entrado con «aws login» y haber publicado la app una vez. Se puede repetir sin problema.
set -e
cd "$(dirname "$0")/.."
ORIGIN="${1%/}"
case "$ORIGIN" in https://*) ;; *) echo "Falta la dirección de la web, por ejemplo: $0 https://entre-todos.amplify.app"; exit 1 ;; esac

info() { aws amplifygen3 backend info --env production --output text --query "$1"; }
BACKEND_URL="$(info BackendUrl)"
KEY="$(info PublishableKey)"
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"
CODE_BUCKET="entre-todos-codigo-$ACCOUNT"

(cd functions/files && npm ci --omit=dev)
aws s3api head-bucket --bucket "$CODE_BUCKET" 2>/dev/null || aws s3 mb "s3://$CODE_BUCKET"
OUT="$(mktemp -d)"
aws cloudformation package --template-file functions/template.yaml --s3-bucket "$CODE_BUCKET" --output-template-file "$OUT/template.yaml"
aws cloudformation deploy --template-file "$OUT/template.yaml" --stack-name entre-todos-files \
  --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset \
  --parameter-overrides BackendUrl="$BACKEND_URL" PublishableKey="$KEY" AppOrigin="$ORIGIN"

FILES_URL="$(aws cloudformation describe-stacks --stack-name entre-todos-files --query 'Stacks[0].Outputs[0].OutputValue' --output text)"
aws amplifygen3 var set VITE_FILES_URL "$FILES_URL" --env production
aws amplifygen3 var set SITE_URL "$ORIGIN" --env production
echo "Listo. Falta volver a publicar la web: aws amplifygen3 deploy --env production"
