default: check

install:
    pnpm install

prepare:
    pnpm dev:prepare

lint:
    pnpm lint

typecheck:
    pnpm typecheck

test:
    pnpm test

build:
    pnpm prepack

check: prepare lint typecheck test build

dev:
    pnpm dev
