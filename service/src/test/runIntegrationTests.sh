#!/bin/bash

docker kill dgraph
sleep 5
docker system prune -f
sleep 5
docker run --rm --name dgraph -p 5080:5080 -p 7080:7080 -p 8000:8000 -p 8080:8080 -p 9080:9080 -dt localhost:5000/sprocketdgraph:v1 &
echo "Waiting for 15 seconds to let DGraph spin back up"
sleep 15 
npm run test:e2e