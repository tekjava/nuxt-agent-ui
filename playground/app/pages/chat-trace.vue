<script setup lang="ts">
import type { ChatTraceItem } from 'nuxt-agent-ui'

const items: ChatTraceItem[] = [{
  text: 'Searched for minimumReleaseAge',
  icon: 'i-lucide-search',
  suffix: '8 results'
}, {
  text: 'Read pnpm-workspace.yaml',
  icon: 'i-lucide-file-text'
}, {
  text: 'Ran pnpm install',
  icon: 'i-lucide-terminal',
  suffix: '14s',
  content: 'Done in 2.1s using pnpm v11.1.1'
}]

const open = ref(true)
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="ChatTrace"
      description="The building block for reasoning, tool calls, sources and more. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    />

    <ThemePanels>
      <ExampleBlock title="Line">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Created branch fix/frozen-lockfile" icon="i-lucide-git-branch" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="States">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Ran pnpm install" icon="i-lucide-circle-check" />
          <UChatTraceLine text="Failed to run pnpm lint" icon="i-lucide-terminal" error />
          <UChatTraceLine text="Run pnpm test" icon="i-lucide-circle" pending />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Loading and streaming">
        <p class="max-w-sm text-xs text-muted">
          The two props are independent. <code>loading</code> swaps the icon for a spinner. <code>streaming</code> shimmers the text and keeps the icon.
        </p>
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Loading only: spinner, no shimmer" icon="i-lucide-terminal" loading />
          <UChatTraceLine text="Streaming only: shimmer, no spinner" icon="i-lucide-file-pen" streaming />
          <UChatTraceLine text="Loading and streaming: spinner and shimmer" icon="i-lucide-terminal" loading streaming />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Suffix">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Edited components/settings/notification-preferences-form.vue" icon="i-lucide-file-pen" suffix="+48 -12" />
          <UChatTraceLine text="Ran pnpm test" icon="i-lucide-terminal" suffix="14s" />
          <UChatTraceLine text="Searched for useChat" icon="i-lucide-search" suffix="8 results" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Suffix: UChatTool vs UChatTraceLine">
        <div class="flex w-full max-w-sm flex-col gap-2">
          <p class="text-xs text-muted">UChatTool</p>
          <UChatTool text="Edited components/settings/notification-preferences-form.vue" suffix="+48 -12" />
          <p class="text-xs text-muted">UChatTraceLine</p>
          <UChatTraceLine text="Edited components/settings/notification-preferences-form.vue" suffix="+48 -12" />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Collapsible">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Ran node --version" icon="i-lucide-terminal">v24.18.0</UChatTraceLine>
          <UChatTraceLine text="Ran pnpm --version" icon="i-lucide-terminal" default-open>
            <pre class="rounded-md bg-elevated/50 px-3 py-2 font-mono text-xs/5 text-default ring ring-default">$ pnpm --version
11.1.1</pre>
          </UChatTraceLine>
          <UChatTraceLine text="Failed to run pnpm install --frozen-lockfile" error>ERR_PNPM_OUTDATED_LOCKFILE Cannot install with frozen-lockfile because pnpm-lock.yaml is not up to date with package.json</UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Ran node --version" icon="i-lucide-terminal" chevron="leading">v24.18.0</UChatTraceLine>
          <UChatTraceLine text="Thought for 4 seconds" chevron="leading">CI installs with a frozen lockfile, so the install stops when package.json and pnpm-lock.yaml disagree.</UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Actions: buttons under the line, which opens to show what they are about">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Run pnpm lint?" icon="i-lucide-terminal" :actions="[{ label: 'Approve' }, { label: 'Deny', color: 'neutral', variant: 'soft' }]">$ pnpm lint</UChatTraceLine>
          <UChatTraceLine text="Failed to run pnpm build" error :actions="[{ label: 'Retry', color: 'neutral', variant: 'soft', icon: 'i-lucide-rotate-ccw' }]" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Controlled">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine v-model:open="open" text="Ran git status" icon="i-lucide-terminal">nothing to commit, working tree clean</UChatTraceLine>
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
          <UChatTraceLine text="Read the plan page" icon="i-lucide-file-text" to="/chat-plan" />
          <UChatTraceLine text="pnpm install" icon="i-lucide-globe" to="https://pnpm.io/cli/install" target="_blank" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Items">
        <UChatTrace :items="items" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Whole turn">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine text="Worked for 38 seconds, 1 command failed" error default-open>
            <UChatTrace>
              <UChatTraceLine text="Thought for 4 seconds" icon="i-lucide-brain">CI installs with a frozen lockfile, so I should check what the last commit changed, then reproduce the install.</UChatTraceLine>
              <UChatTraceLine text="Ran git diff --stat HEAD~1" icon="i-lucide-terminal" suffix="1 file">package.json | 2 +-</UChatTraceLine>
              <UChatTraceLine text="Failed to run pnpm install --frozen-lockfile" error />
              <UChatTraceLine text="Running pnpm install" loading streaming />
              <UChatTraceLine text="Commit the lockfile" icon="i-lucide-circle" pending />
            </UChatTrace>
          </UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
