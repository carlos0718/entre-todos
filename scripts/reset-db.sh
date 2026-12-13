#!/bin/sh
# Vacía la base LOCAL de Amplify y vuelve a aplicar las migraciones. «local reset» no borra el esquema private.
set -e
aws amplifygen3 local db query "drop schema if exists private cascade" > /dev/null
aws amplifygen3 local reset --yes
