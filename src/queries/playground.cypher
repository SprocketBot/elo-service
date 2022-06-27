CREATE (nigel:Player {name: 'Nigel Thornbrake'})
CREATE (crj:Player {name: 'CodeRedJack'})

CREATE (m1:Match {matchID:1})
CREATE (nigel)-[:PlayedIn]->(m1)
CREATE (crj)-[:PlayedIn]->(m1)

CREATE (m2:Match {matchID:2})
CREATE (nigel)-[:PlayedIn]->(m2)
CREATE (crj)-[:PlayedIn]->(m2)

CREATE (m3:Match {matchID:3})
CREATE (nigel)-[:PlayedIn]->(m3)
CREATE (crj)-[:PlayedIn]->(m3)

CREATE (m4:Match {matchID:4})
CREATE (nigel)-[:PlayedIn]->(m4)
CREATE (crj)-[:PlayedIn]->(m4)

CREATE (m5:Match {matchID:5})
CREATE (nigel)-[:PlayedIn]->(m5)
CREATE (crj)-[:PlayedIn]->(m5)

CREATE (s1:Series {seriesId:1})
CREATE (m1)-[:PartOf]->(s1)
CREATE (m2)-[:PartOf]->(s1)
CREATE (m3)-[:PartOf]->(s1)
CREATE (m4)-[:PartOf]->(s1)
CREATE (m5)-[:PartOf]->(s1)

MATCH (s1 {seriesId:1})-[:PartOf]->()-[:PlayedIn]->(player)
RETURN player.name