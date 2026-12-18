# Linky, prebuilt for Hostinger

This branch holds the built app, made by `deploy/hostinger/build-bundle.sh` on the
`hostinger-selfhost` branch. Hostinger installs the packages in `package.json` and runs
`start.js`, which backs up and migrates the SQLite database in ~/linky-data, then serves
the API, editor and landing site on one port. Pushing to this branch redeploys the site.
