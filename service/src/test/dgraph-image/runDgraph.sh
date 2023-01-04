#!/bin/bash
dgraph zero --my=127.0.0.1:5080 &
dgraph alpha --my=127.0.0.1:7080 --zero=127.0.0.1:5080 --security whitelist=10.0.0.0/8,172.0.0.0/8,192.168.0.0/16,127.0.0.1 &

echo "Yes, I'm here"
cat /etc/hosts

wait -n
exit $?
