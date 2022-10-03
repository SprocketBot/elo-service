#!/bin/bash

docker build -t sprocketdgraph .
docker run --name dgraph -p 5080:5080 -p 7080:7080 -p 8080:8080 -p 9080:9080 -dt sprocketdgraph &

# docker run -it sprocketdgraph