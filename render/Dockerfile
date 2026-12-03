# syntax=docker/dockerfile:1
# Build BracketArena (JDK 21 + Maven) and serve it as / from Tomcat 11.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml ./
RUN mvn --batch-mode --no-transfer-progress dependency:go-offline
COPY src ./src
COPY test ./test
COPY web ./web
RUN mvn --batch-mode --no-transfer-progress -DskipTests clean package

FROM tomcat:11.0-jdk21-temurin
ENV PORT=10000
ENV JAVA_TOOL_OPTIONS="-Dfile.encoding=UTF-8 -XX:+UseSerialGC -XX:MaxRAMPercentage=65.0"
RUN rm -rf /usr/local/tomcat/webapps/*
COPY --from=build /workspace/target/BracketArena.war /usr/local/tomcat/webapps/ROOT.war
COPY docker/entrypoint.sh /usr/local/bin/bracket-entrypoint.sh
RUN chmod 755 /usr/local/bin/bracket-entrypoint.sh
EXPOSE 10000
ENTRYPOINT ["/usr/local/bin/bracket-entrypoint.sh"]
