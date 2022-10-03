# Building a DGraph Image

This folder contains all the files you'll need to build your own standalone
image of DGraph, which will be accessible over the normal ports from the host
machine it runs on. This is *intended* for use to create images of Sprocket's
Elo database for use in integration testing. Due to funkiness with DGraph and
importing data via fs copies, we have to build them from scratch :/. 

Here's what you need to do:

## Dependencies

Docker (preferably on linux, this isn't tested with Docker for Windows)
An internet connection

## Steps

- run `buildImage.sh` in this directory
    - This will both build the image and run it in the background, with
      container name `dgraph`
- `curl -X POST http://localhost:8080/alter '$SCHEMA'
    - $SCHEMA can be whatever valid DGraph schema you want, provided that it has
      no comments or blank lines in the string. See `Dgraph.schema.curlable` in
      this directory for an example
- The DB is now live and accessible on your local machine to elo service,
  provided you configure it that way. 
    - I.e. you don't give it a cloud dgraph URL in your .env.
- `npm run dev` in elo service, and run whatever migrations necessary to get
  your data piped into the DB. 
- Once the database is in a state you'd like to save, stop and commit the container to a
  new image (funny words to say "take a snapshot of the container")
    - `docker stop $SHA_FROM_EARLIER
    - `docker commit dgraph`.
    - Make a note of the SHA that is returned from this command
- Tag the newly created image. This uploads a copy to whatever registry you
  choose, sort of like pushing to Github
    - `docker tag $SHA_FROM_EARLIER localhost:5000/sprocketdgraph:$VERSION`
    - This example pushes our image to a locally hosted registry. YMMV.
- You can now pull that image back from your registry whenever you want to run a
  test with that *exact* database and copy of the data. 
    - `docker run -d localhost:5000/sprocketdgraph:$VERSION`