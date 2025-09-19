SHELL := /bin/bash
PWD := $(shell pwd)

all:

build-system:
	docker build -f ./Dockerfile -t "melodia-backoffice:latest" .
.PHONY: build-system

up-local: build-system
	docker compose -f docker-compose-local.yaml up -d --build --remove-orphans
.PHONY: up-local

up-remote: build-system
	docker compose -f docker-compose-remote.yaml up -d --build --remove-orphans
.PHONY: up-remote

down-local:
	docker compose -f docker-compose-local.yaml down
.PHONY: down-local
