.DEFAULT_GOAL := help
.PHONY: help up down dev uat

ifneq ($(strip $(MAKECMDGOALS)),)
ifneq ($(MAKECMDGOALS),help)
ifneq ($(words $(MAKECMDGOALS)),2)
$(error Используйте make up dev, make up uat, make down dev или make down uat)
endif
ifeq ($(filter $(firstword $(MAKECMDGOALS)),up down),)
$(error Первым укажите up или down)
endif
ifeq ($(filter $(lastword $(MAKECMDGOALS)),dev uat),)
$(error Вторым укажите dev или uat)
endif
endif
endif

ifeq ($(lastword $(MAKECMDGOALS)),dev)
COMPOSE = docker compose -p control-tower -f "$(CURDIR)/compose.yaml" -f "$(HOME)/.config/ct-coffee-dev/compose.dev.yaml" -f "$(HOME)/.config/ct-coffee-dev/compose.local.yaml"
else
COMPOSE = docker compose -p ct-coffee-uat --env-file "$(HOME)/.config/ct-coffee-uat/uat.env" -f "$(HOME)/.config/ct-coffee-uat/compose.yaml"
endif

help:
	@printf '%s\n' 'make up dev    Запустить dev' 'make up uat    Запустить UAT' 'make down dev  Остановить dev' 'make down uat  Остановить UAT' 'Тома баз данных сохраняются.'

up:
	$(COMPOSE) up -d --no-build

down:
	$(COMPOSE) down

# dev and uat select a configuration; they do not execute actions on their own.
dev uat:
	@:
