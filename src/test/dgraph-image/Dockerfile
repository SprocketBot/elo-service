FROM dgraph/dgraph:latest
COPY ./runDgraph.sh /runDgraph.sh
RUN chmod 755 /runDgraph.sh

EXPOSE 5080
EXPOSE 7080
EXPOSE 8080
EXPOSE 9080

ENTRYPOINT /runDgraph.sh