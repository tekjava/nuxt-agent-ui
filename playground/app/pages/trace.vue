<script setup lang="ts">
import type { TraceLineProps } from 'nuxt-agent-ui'

const items: TraceLineProps[] = [{
  title: 'Searched for minimumReleaseAge',
  icon: 'i-lucide-search',
  description: '8 results'
}, {
  title: 'Read pnpm-workspace.yaml',
  icon: 'i-lucide-file-text'
}, {
  title: 'Ran pnpm install',
  icon: 'i-lucide-terminal',
  description: '14s',
  content: 'Done in 2.1s using pnpm v11.1.1'
}]

const open = ref(true)
</script>

<template>
  <div class="flex flex-col gap-6">
    <UPageHeader
      title="Trace"
      description="The building block for reasoning, tool calls, sources and more. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    />

    <ThemePanels>
      <ExampleBlock title="Line">
        <UTrace class="max-w-sm">
          <UTraceLine title="Created branch fix/frozen-lockfile" icon="i-lucide-git-branch" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Status">
        <UTrace class="max-w-sm">
          <UTraceLine title="Ran pnpm install" icon="i-lucide-circle-check" />
          <UTraceLine title="Failed to run pnpm lint" icon="i-lucide-circle-alert" status="error" />
          <UTraceLine title="Running pnpm build" icon="i-lucide-loader-circle" status="running" :ui="{ leadingIcon: 'animate-spin' }" />
          <UTraceLine title="Run pnpm test" icon="i-lucide-circle" status="pending" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Description">
        <UTrace class="max-w-sm">
          <UTraceLine title="Edited components/settings/notification-preferences-form.vue" icon="i-lucide-file-pen" description="+48 -12" />
          <UTraceLine title="Ran pnpm test" icon="i-lucide-terminal" description="14s" />
          <UTraceLine title="Searched for useChat" icon="i-lucide-search" description="8 results" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Collapsible">
        <UTrace class="max-w-sm">
          <UTraceLine title="Ran node --version" icon="i-lucide-terminal" content="v24.18.0" />
          <UTraceLine title="Ran pnpm --version" icon="i-lucide-terminal" default-open>
            <pre class="rounded-md bg-elevated/50 px-3 py-2 font-mono text-xs/5 text-default ring ring-default">$ pnpm --version
11.1.1</pre>
          </UTraceLine>
          <UTraceLine title="Failed to run pnpm install --frozen-lockfile" icon="i-lucide-circle-alert" status="error" content="ERR_PNPM_OUTDATED_LOCKFILE Cannot install with frozen-lockfile because pnpm-lock.yaml is not up to date with package.json" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Leading chevron">
        <UTrace class="max-w-sm">
          <UTraceLine title="Ran node --version" icon="i-lucide-terminal" chevron="leading" content="v24.18.0" />
          <UTraceLine title="Thought for 4 seconds" chevron="leading" content="CI installs with a frozen lockfile, so the install stops when package.json and pnpm-lock.yaml disagree." />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Controlled">
        <UTrace class="max-w-sm">
          <UTraceLine v-model:open="open" title="Ran git status" icon="i-lucide-terminal" content="nothing to commit, working tree clean" />
        </UTrace>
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
        <UTrace class="max-w-sm">
          <UTraceLine title="Read the trace page" icon="i-lucide-file-text" to="/trace" />
          <UTraceLine title="pnpm install" icon="i-lucide-globe" to="https://pnpm.io/cli/install" target="_blank" />
        </UTrace>
      </ExampleBlock>

      <ExampleBlock title="Items">
        <UTrace :items="items" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Whole turn">
        <UTrace class="max-w-sm">
          <UTraceLine title="Worked for 38 seconds" icon="i-lucide-brain" default-open>
            <UTrace>
              <UTraceLine title="Thought for 4 seconds" icon="i-lucide-brain" content="CI installs with a frozen lockfile, so I should check what the last commit changed, then reproduce the install." />
              <UTraceLine title="Ran git diff --stat HEAD~1" icon="i-lucide-terminal" description="1 file" content="package.json | 2 +-" />
              <UTraceLine title="Failed to run pnpm install --frozen-lockfile" icon="i-lucide-circle-alert" status="error" />
              <UTraceLine title="Running pnpm install" icon="i-lucide-loader-circle" status="running" :ui="{ leadingIcon: 'animate-spin' }" />
              <UTraceLine title="Commit the lockfile" icon="i-lucide-circle" status="pending" />
            </UTrace>
          </UTraceLine>
        </UTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
