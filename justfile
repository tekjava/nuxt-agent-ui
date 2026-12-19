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

check: prepare lint typecheck test

dev:
    pnpm dev
