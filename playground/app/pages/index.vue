<template>
  <UPageGrid>
    <UPageCard
      title="ChatTrace"
      description="A line for one thing the agent did, and the list that holds such lines."
      icon="i-lucide-list-tree"
      to="/chat-trace"
    />
    <UPageCard
      title="ChatPlan"
      description="The steps the agent plans to take, and how far it has got."
      icon="i-lucide-route"
      to="/chat-plan"
    />
    <UPageCard
      title="ChatQueue"
      description="The agent's todo list, split into what is left and what is done."
      icon="i-lucide-list-todo"
      to="/chat-queue"
    />
    <UPageCard
      title="ChatTask"
      description="The steps the agent takes, as it takes them."
      icon="i-lucide-circle-check"
      to="/chat-task"
    />
    <UPageCard
      title="ChatTerminal"
      description="A command the agent runs, with its output as it streams."
      icon="i-lucide-terminal"
      to="/chat-terminal"
    />
    <UPageCard
      title="ChatSubagent"
      description="A subagent run, with its tool calls and result."
      icon="i-lucide-bot"
      to="/chat-subagent"
    />
    <UPageCard
      title="ChatConfirmation"
      description="A yes or no the agent asks for before a tool runs."
      icon="i-lucide-shield-question"
      to="/chat-confirmation"
    />
    <UPageCard
      title="ChatQuestionnaire"
      description="Questions with options, answered once and then locked."
      icon="i-lucide-list-checks"
      to="/chat-questionnaire"
    />
    <UPageCard
      title="ChatSources"
      description="The links the agent used for a reply."
      icon="i-lucide-globe"
      to="/chat-sources"
    />
    <UPageCard
      title="ChatChainOfThought"
      description="A summary that opens into the steps the agent took."
      icon="i-lucide-list-tree"
      to="/chat-chain-of-thought"
    />
    <UPageCard
      title="ChatStackTrace"
      description="A failed tool call and its stack frames."
      icon="i-lucide-layers"
      to="/chat-stack-trace"
    />
    <UPageCard
      title="ChatTestResults"
      description="A test run by the agent, with its suites and failures."
      icon="i-lucide-flask-conical"
      to="/chat-test-results"
    />
  </UPageGrid>
</template>
