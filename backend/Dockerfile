FROM m.daocloud.io/docker.io/library/maven:3.9.9-eclipse-temurin-8 AS builder
WORKDIR /workspace

COPY pom.xml .
COPY settings-docker.xml /root/.m2/settings.xml
RUN mvn -DskipTests dependency:go-offline

COPY src ./src
RUN mvn -DskipTests package

FROM m.daocloud.io/docker.io/library/eclipse-temurin:8-jre
WORKDIR /app

COPY --from=builder /workspace/target/lost-found-system-0.0.1-SNAPSHOT.jar app.jar

EXPOSE 20000

ENTRYPOINT ["java", "-jar", "app.jar"]
