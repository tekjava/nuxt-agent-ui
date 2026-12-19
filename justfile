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

# Builds and typechecks the plain Vue playground against the built package, so it runs after build
build-vue:
    pnpm dev:vue:build
    pnpm dev:vue:typecheck

check: prepare lint typecheck test build build-vue

dev:
    pnpm dev

dev-vue:
    pnpm dev:vue
