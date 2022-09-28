FROM dgraph/dgraph:latest
COPY ./ /dgraph
COPY ./runDgraph.sh /runDgraph.sh
RUN chmod 755 /runDgraph.sh

ENTRYPOINT /runDgraph.sh