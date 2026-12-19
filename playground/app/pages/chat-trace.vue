<script setup lang="ts">
import type { ChatTraceLineProps } from 'nuxt-agent-ui'

const items: ChatTraceLineProps[] = [{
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
      title="ChatTrace"
      description="The building block for reasoning, tool calls, sources and more. Both panels render the same markup, one forced light and one forced dark."
      class="py-0 pb-6"
    />

    <ThemePanels>
      <ExampleBlock title="Line">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine title="Created branch fix/frozen-lockfile" icon="i-lucide-git-branch" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Status">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine title="Ran pnpm install" icon="i-lucide-circle-check" />
          <UChatTraceLine title="Failed to run pnpm lint" icon="i-lucide-circle-alert" status="error" />
          <UChatTraceLine title="Running pnpm build" status="running" />
          <UChatTraceLine title="Running pnpm publish" icon="i-lucide-package" status="running" />
          <UChatTraceLine title="Run pnpm test" icon="i-lucide-circle" status="pending" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Description">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine title="Edited components/settings/notification-preferences-form.vue" icon="i-lucide-file-pen" description="+48 -12" />
          <UChatTraceLine title="Ran pnpm test" icon="i-lucide-terminal" description="14s" />
          <UChatTraceLine title="Searched for useChat" icon="i-lucide-search" description="8 results" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Collapsible">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine title="Ran node --version" icon="i-lucide-terminal" content="v24.18.0" />
          <UChatTraceLine title="Ran pnpm --version" icon="i-lucide-terminal" default-open>
            <pre class="rounded-md bg-elevated/50 px-3 py-2 font-mono text-xs/5 text-default ring ring-default">$ pnpm --version
11.1.1</pre>
          </UChatTraceLine>
          <UChatTraceLine title="Failed to run pnpm install --frozen-lockfile" icon="i-lucide-circle-alert" status="error" content="ERR_PNPM_OUTDATED_LOCKFILE Cannot install with frozen-lockfile because pnpm-lock.yaml is not up to date with package.json" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Leading chevron">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine title="Ran node --version" icon="i-lucide-terminal" chevron="leading" content="v24.18.0" />
          <UChatTraceLine title="Thought for 4 seconds" chevron="leading" content="CI installs with a frozen lockfile, so the install stops when package.json and pnpm-lock.yaml disagree." />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Controlled">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine v-model:open="open" title="Ran git status" icon="i-lucide-terminal" content="nothing to commit, working tree clean" />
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
          <UChatTraceLine title="Read the trace page" icon="i-lucide-file-text" to="/chat-trace" />
          <UChatTraceLine title="pnpm install" icon="i-lucide-globe" to="https://pnpm.io/cli/install" target="_blank" />
        </UChatTrace>
      </ExampleBlock>

      <ExampleBlock title="Items">
        <UChatTrace :items="items" class="max-w-sm" />
      </ExampleBlock>

      <ExampleBlock title="Whole turn">
        <UChatTrace class="max-w-sm">
          <UChatTraceLine title="Worked for 38 seconds, 1 command failed" icon="i-lucide-brain" status="error" default-open>
            <UChatTrace>
              <UChatTraceLine title="Thought for 4 seconds" icon="i-lucide-brain" content="CI installs with a frozen lockfile, so I should check what the last commit changed, then reproduce the install." />
              <UChatTraceLine title="Ran git diff --stat HEAD~1" icon="i-lucide-terminal" description="1 file" content="package.json | 2 +-" />
              <UChatTraceLine title="Failed to run pnpm install --frozen-lockfile" icon="i-lucide-circle-alert" status="error" />
              <UChatTraceLine title="Running pnpm install" status="running" />
              <UChatTraceLine title="Commit the lockfile" icon="i-lucide-circle" status="pending" />
            </UChatTrace>
          </UChatTraceLine>
        </UChatTrace>
      </ExampleBlock>
    </ThemePanels>
  </div>
</template>
