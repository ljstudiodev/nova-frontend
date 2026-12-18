#!/bin/sh
set -e

echo "Uploading services"
exec nginx -g 'daemon off;'
