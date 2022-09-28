#!/bin/bash

cp ../elo-service/test/Dockerfile .
cp ../elo-service/test/runDgraph.sh .

docker build -t sprocketdgraph .
docker run -dt sprocketdgraph &