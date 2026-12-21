<script setup lang="ts">
import type { ChatTraceItem } from 'nuxt-agent-ui'

const items: ChatTraceItem[] = [{
  text: 'Searched for defineRouteRules',
  icon: 'i-lucide-search'
}, {
  text: 'Read nuxt.config.ts',
  icon: 'i-lucide-file-text'
}, {
  text: 'Ran pnpm up nuxt',
  icon: 'i-lucide-terminal'
}]

const open = ref(true)
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTrace"
      description="A line for one thing the agent did, and the list that holds such lines."
      class="py-0 pb-6"
    />

    <div class="flex flex-col gap-10">
      <ExampleBlock title="Line">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Created the branch chore/upgrade-nuxt" icon="i-lucide-git-branch" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="States">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Ran pnpm up nuxt" icon="i-lucide-circle-check" />
          <UChatTraceLine text="Could not run pnpm typecheck" icon="i-lucide-terminal" error />
          <UChatTraceLine text="Run pnpm build" icon="i-lucide-circle" pending />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Loading and streaming">
        <p class="max-w-sm text-xs text-muted">
          Each prop works alone. <code>loading</code> puts a spinner in place of the icon. <code>streaming</code> runs a shimmer over the text and leaves the icon.
        </p>
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Only loading: a spinner and still text" icon="i-lucide-terminal" loading />
          <UChatTraceLine text="Only streaming: the icon and a shimmer" icon="i-lucide-file-pen" streaming />
          <UChatTraceLine text="Both: a spinner and a shimmer" icon="i-lucide-terminal" loading streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Suffix">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Edited app/components/dashboard/WeeklyActivityOverviewChart.vue" icon="i-lucide-file-pen" suffix="+31 -9" />
          <UChatTraceLine text="Ran pnpm typecheck" icon="i-lucide-terminal" suffix="22s" />
          <UChatTraceLine text="Searched for useAsyncData" icon="i-lucide-search" suffix="17 matches" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Suffix: UChatTool vs UChatTraceLine">
        <div class="flex w-full max-w-sm flex-col gap-2">
          <p class="text-xs text-muted">UChatTool</p>
          <UChatTool text="Edited app/components/dashboard/WeeklyActivityOverviewChart.vue" suffix="+31 -9" />
          <p class="text-xs text-muted">UChatTraceLine</p>
          <UChatTraceLine text="Edited app/components/dashboard/WeeklyActivityOverviewChart.vue" suffix="+31 -9" />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Collapsible">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Ran pnpm outdated nuxt" icon="i-lucide-terminal">nuxt  4.1.3  4.2.0</UChatTraceLine>
          <UChatTraceLine text="Ran pnpm why vue" icon="i-lucide-terminal" default-open>
            <pre class="rounded-md bg-elevated/50 px-3 py-2 font-mono text-xs/5 text-default ring ring-default">$ pnpm why vue
nuxt 4.2.0
  vue 3.5.22</pre>
          </UChatTraceLine>
          <UChatTraceLine text="Could not run pnpm typecheck" error>app/pages/index.vue(12,7): error TS2322: Type 'string | undefined' is not assignable to type 'string'.</UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Ran pnpm outdated nuxt" icon="i-lucide-terminal" chevron="leading">nuxt  4.1.3  4.2.0</UChatTraceLine>
          <UChatTraceLine text="Thought for 6 seconds" chevron="leading">The new version types a route param as possibly undefined, so the page has to handle a missing id.</UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Actions: buttons under the line, which opens to show what they are about">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Run pnpm up nuxt?" icon="i-lucide-terminal" :actions="[{ label: 'Approve' }, { label: 'Deny', color: 'neutral', variant: 'soft' }]">$ pnpm up nuxt</UChatTraceLine>
          <UChatTraceLine text="Could not run pnpm build" error :actions="[{ label: 'Run it again', color: 'neutral', variant: 'soft', icon: 'i-lucide-rotate-ccw' }]" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Controlled">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine v-model:open="open" text="Ran git branch --show-current" icon="i-lucide-terminal">chore/upgrade-nuxt</UChatTraceLine>
        </UChatTrace>
        <UButton
          :label="open ? 'Close' : 'Open'"
          size="xs"
          color="neutral"
          variant="subtle"
          class="self-start"
          @click="open = !open"
        />
      </ExampleBlock>

      <ExampleBlock title="Link">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Read nuxt.config.ts" icon="i-lucide-file-text" to="#link" />
          <UChatTraceLine text="Upgrade guide" suffix="nuxt.com" icon="i-lucide-globe" to="https://nuxt.com/docs/getting-started/upgrade" target="_blank" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Items">
        <UChatTrace :items="items" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Whole turn">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Worked for 1m 38s, 1 command did not run" error default-open>
            <UChatTrace>
              <UChatTraceLine text="Thought" suffix="9s" icon="i-lucide-brain">
                <span>Before I upgrade anything I want to know which version is installed and whether the types pass today.</span>
              </UChatTraceLine>
              <UChatTraceLine text="Ran 2 commands, 1 did not run" icon="i-lucide-terminal" error default-open>
                <UChatTrace>
                  <UChatTerminal command="pnpm outdated nuxt" output="nuxt  4.1.3  4.2.0" :exit-code="0" />
                  <UChatTerminal command="pnpm typecheck" output="spawn vue-tsc ENOENT" error default-open />
                </UChatTrace>
              </UChatTraceLine>
            </UChatTrace>
            <p class="mt-2 text-default">
              Nuxt is one minor behind and vue-tsc is not installed. Reading the config next.
            </p>
            <UChatTrace class="mt-2">
              <UChatTraceLine text="Read nuxt.config.ts" icon="i-lucide-file-text" to="#turn" />
            </UChatTrace>
          </UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>
    </div>
  </div>
</template>
