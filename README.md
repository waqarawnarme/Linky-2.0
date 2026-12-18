# Linky, prebuilt for Hostinger

This branch holds the built app, made by `deploy/hostinger/build-bundle.sh` on the
`hostinger-selfhost` branch. Hostinger installs the packages in `package.json` and runs
`start.js`, which applies database migrations, then serves the API, editor and landing
site on one port. Settings and secrets come from the site's environment variables.
