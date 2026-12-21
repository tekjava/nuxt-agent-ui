import { describe, it, expect } from 'vitest'
import { h, nextTick } from 'vue'
import { axe } from 'vitest-axe'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UKbd from '@nuxt/ui/components/Kbd.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UCheckboxGroup from '@nuxt/ui/components/CheckboxGroup.vue'
import UInput from '@nuxt/ui/components/Input.vue'
import URadioGroup from '@nuxt/ui/components/RadioGroup.vue'
import ChatQuestionnaire from '../../src/runtime/components/ChatQuestionnaire.vue'
import type { ChatQuestionnaireAnswers, ChatQuestionnaireQuestion } from '../../src/runtime/components/ChatQuestionnaire.vue'
import { renderEach } from '../component-render'

describe('ChatQuestionnaire', () => {
  const single: ChatQuestionnaireQuestion = {
    name: 'approach',
    text: 'How should I approach this refactor?',
    options: ['Smallest safe change', 'One module at a time', 'Rewrite it']
  }

  const multiple: ChatQuestionnaireQuestion = {
    name: 'context',
    text: 'What should I read first?',
    description: 'Select all that apply.',
    multiple: true,
    options: [{ label: 'Source files', value: 'source' }, { label: 'Tests', value: 'tests', description: 'The existing specs.' }, { label: 'Docs', value: 'docs' }]
  }

  const other: ChatQuestionnaireQuestion = { ...single, other: true }

  const props = { questions: [single] }

  const radios = (wrapper: VueWrapper) => wrapper.findAll('[role="radio"]')
  const checkboxes = (wrapper: VueWrapper) => wrapper.findAll('[role="checkbox"]')
  const checked = (wrapper: VueWrapper, role = 'radio') => wrapper.findAll(`[role="${role}"]`).map(item => item.attributes('aria-checked'))
  const actions = (wrapper: VueWrapper) => wrapper.findAll('[data-slot="actions"] button')
  const action = (wrapper: VueWrapper, label: string) => actions(wrapper).find(button => button.text() === label) ?? wrapper.find('[data-slot="actions"] [data-slot="none"]')
  const submitButton = (wrapper: VueWrapper) => action(wrapper, 'Submit')
  // Next through the questions, then a click on Submit, which does nothing while it is disabled or gone
  const send = async (wrapper: VueWrapper) => {
    for (let step = 0; step < 5 && action(wrapper, 'Next').exists(); step++) await action(wrapper, 'Next').trigger('click')

    if (submitButton(wrapper).exists()) await submitButton(wrapper).trigger('click')
  }
  const shown = (wrapper: VueWrapper) => wrapper.findAll('[data-slot="question"]').filter(question => question.attributes('hidden') === undefined).map(question => question.find('legend').text())
  const otherInput = (wrapper: VueWrapper) => wrapper.find('input[type="text"]')
  const last = (wrapper: VueWrapper, event: string) => (wrapper.emitted(event) ?? []).at(-1)

  renderEach(ChatQuestionnaire, [
    // Props
    ['a single choice', { props }],
    ['a multiple choice with a description', { props: { questions: [multiple] } }],
    ['a free text option', { props: { questions: [other] } }],
    ['several questions', { props: { questions: [single, multiple] } }],
    ['with defaultValue', { props: { questions: [single, multiple], defaultValue: { approach: 'Rewrite it', context: ['tests'] } } }],
    ['answered', { props: { questions: [single, multiple], modelValue: { approach: 'Rewrite it', context: ['source', 'docs'] }, answered: true } }],
    ['answered with free text', { props: { questions: [other], modelValue: { approach: 'Ask me before each file' }, answered: true } }],
    ['dismissed', { props: { ...props, dismissed: true } }],
    ['with error', { props: { ...props, modelValue: { approach: 'Rewrite it' }, error: true } }],
    ['with loading', { props: { ...props, loading: true } }],
    ['with disabled', { props: { ...props, disabled: true, dismissible: true } }],
    ['with dismissible', { props: { ...props, dismissible: true } }],
    ['with labels', { props: { questions: [other], dismissible: true, submitLabel: 'Envoyer', dismissLabel: 'Passer', otherLabel: 'Autre', otherPlaceholder: 'Votre réponse' } }],
    ['with color and size', { props: { ...props, color: 'neutral' as const, size: 'xs' as const } }],
    ['with shortcuts', { props: { questions: [multiple], shortcuts: 'letters' as const } }],
    ['with variant buttons', { props: { ...props, variant: 'buttons' as const } }],
    ['with variant buttons answered', { props: { ...props, variant: 'buttons' as const, modelValue: { approach: 'Rewrite it' }, answered: true } }],
    ['with class', { props: { ...props, class: 'my-5' } }],
    ['with ui', { props: { questions: [multiple], ui: { legend: 'text-base', description: 'italic', actions: 'justify-start' } } }],
    // Slots
    ['with description slot', { props, slots: { description: () => h('em', 'Pick one.') } }],
    ['with actions slot', { props, slots: { actions: () => h('button', { type: 'submit' }, 'Send') } }]
  ])

  it('renders a radio group per single choice and a checkbox group per multiple choice, named by the question', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple] } })
    const legends = wrapper.findAll('legend')

    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.attributes('role')).toBe('group')
    expect(wrapper.attributes('aria-label')).toBeUndefined()
    // While it waits the group is named by the question that shows
    expect(wrapper.attributes('aria-labelledby')!.split(' ').map(id => wrapper.find(`[id="${id}"]`).text())).toEqual(['How should I approach this refactor?'])
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.findAll('button[type="submit"]')).toHaveLength(0)
    expect(radios(wrapper)).toHaveLength(3)
    expect(checkboxes(wrapper)).toHaveLength(3)
    expect(wrapper.findAll('fieldset')).toHaveLength(2)
    expect(legends[0]!.text()).toBe('How should I approach this refactor?')
    expect(legends[0]!.classes()).toEqual(expect.arrayContaining(['block', 'font-medium', 'mb-1', 'text-default']))
    expect(legends[0]!.classes().filter(name => ['text-base', 'text-highlighted'].includes(name))).toEqual([])
    expect(legends[1]!.text()).toContain('What should I read first?')
    expect(legends[1]!.find('[data-slot="description"]').text()).toBe('Select all that apply.')
    expect(wrapper.text()).toContain('The existing specs.')
  })

  it('keeps Submit enabled, and with an answer missing goes to the first question that lacks one and says why', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple], defaultItem: 'context' }, attachTo: document.body })

    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined()

    await submitButton(wrapper).trigger('click')
    await nextTick()

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('update:item')).toEqual([['approach']])
    expect(shown(wrapper)).toEqual(['How should I approach this refactor?'])
    expect(wrapper.findAll('[data-slot="error"]').map(error => error.text())).toEqual(['Choose an answer to continue.'])
    expect(document.activeElement).toBe(radios(wrapper)[0]!.element)

    await radios(wrapper)[1]!.trigger('click')
    await action(wrapper, 'Next').trigger('click')
    await submitButton(wrapper).trigger('click')
    await nextTick()

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(shown(wrapper)).toEqual(['What should I read first?Select all that apply.'])
    expect(wrapper.find('[data-slot="error"]').exists()).toBe(true)
    expect(document.activeElement).toBe(checkboxes(wrapper)[0]!.element)

    await checkboxes(wrapper)[2]!.trigger('click')

    expect(wrapper.find('[data-slot="error"]').exists()).toBe(false)

    await submitButton(wrapper).trigger('click')

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'One module at a time', context: ['docs'] }]])

    wrapper.unmount()
  })

  it('stays on the question the caller holds with item, and still marks the one that lacks an answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple], item: 'context', defaultValue: { context: ['docs'] } } })

    await submitButton(wrapper).trigger('click')
    await nextTick()

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('update:item')).toEqual([['approach']])
    expect(shown(wrapper)).toEqual(['What should I read first?Select all that apply.'])

    await wrapper.setProps({ item: 'approach' })

    expect(wrapper.find('[data-slot="error"]').text()).toBe('Choose an answer to continue.')
  })

  it('does not wait for a question that is not required', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, { ...multiple, required: false }] } })

    await radios(wrapper)[0]!.trigger('click')
    await action(wrapper, 'Next').trigger('click')

    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined()

    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Smallest safe change' }]])
  })

  it('submits an empty answer when nothing is chosen and no question is required', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, required: false }, { ...multiple, required: false, other: true }] } })

    await action(wrapper, 'Next').trigger('click')

    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined()

    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[{}]])
  })

  it('leaves a question out of the answers when its choices are taken back', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...multiple, required: false, other: true }] } })

    await checkboxes(wrapper)[0]!.trigger('click')
    await checkboxes(wrapper)[0]!.trigger('click')
    await otherInput(wrapper).setValue('  ')
    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[{}]])
  })

  it('shows an empty answer as answered, with nothing marked', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, required: false }], modelValue: {}, answered: true } })

    expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
  })

  it('emits the answers on submit: a string for a single choice, an array in option order for a multiple choice', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple] } })

    await radios(wrapper)[1]!.trigger('click')
    await checkboxes(wrapper)[2]!.trigger('click')
    await checkboxes(wrapper)[0]!.trigger('click')

    expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'One module at a time', context: ['source', 'docs'] }])
    expect(wrapper.emitted('submit')).toBeUndefined()

    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'One module at a time', context: ['source', 'docs'] }]])
  })

  it('does not submit one question while its required answer is missing: it shows the message and focuses the first option', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props, attachTo: document.body })

    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined()

    await send(wrapper)
    await nextTick()

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('update:item')).toBeUndefined()
    expect(wrapper.find('[data-slot="error"]').text()).toBe('Choose an answer to continue.')
    expect(document.activeElement).toBe(radios(wrapper)[0]!.element)

    wrapper.unmount()
  })

  it('shows the message through the form field of Nuxt UI, which gives the options and the text input its error color and names the message for them', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })
    const boxes = () => wrapper.findAll('fieldset [data-slot="item"]').map(item => item.classes())

    expect(boxes().every(classes => classes.includes('border-default') && !classes.includes('border-error'))).toBe(true)
    expect(otherInput(wrapper).classes()).not.toContain('ring-error')

    await send(wrapper)

    const error = wrapper.find('[data-slot="error"]')
    const fieldset = wrapper.find('fieldset')

    expect(error.classes()).toEqual(expect.arrayContaining(['mt-2', 'text-error']))
    expect(error.attributes('id')).toBeTruthy()
    expect(fieldset.attributes('aria-invalid')).toBe('true')
    expect(fieldset.attributes('aria-describedby')).toBe(error.attributes('id'))
    expect(otherInput(wrapper).attributes('aria-invalid')).toBe('true')
    expect(boxes().every(classes => classes.includes('border-default') && classes.includes('not-has-disabled:has-focus-visible:border-error'))).toBe(true)
    expect(otherInput(wrapper).classes()).toContain('ring-error')

    await radios(wrapper)[0]!.trigger('click')

    expect(boxes().some(classes => classes.some(name => name.endsWith('border-error')))).toBe(false)
    expect(wrapper.find('fieldset').attributes('aria-invalid')).toBe('false')
    expect(otherInput(wrapper).classes()).not.toContain('ring-error')
  })

  it('keeps the error border on the option that has the focus while the message shows, with its focus outline', async () => {
    for (const question of [other, { ...other, multiple: true }]) {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [question] } })
      const boxes = () => wrapper.findAll('fieldset [data-slot="item"]').map(item => item.classes())
      const focusBorders = () => boxes().map(classes => classes.filter(name => name.includes('has-focus-visible:border-')))

      expect(focusBorders().every(names => names.join() === 'not-has-disabled:has-focus-visible:border-primary')).toBe(true)

      await send(wrapper)

      expect(boxes()).toHaveLength(3)
      expect(focusBorders().every(names => names.join() === 'not-has-disabled:has-focus-visible:border-error')).toBe(true)
      expect(boxes().every(classes => classes.includes('has-focus-visible:outline-3'))).toBe(true)

      await wrapper.find('[role="radio"], [role="checkbox"]').trigger('click')

      expect(focusBorders().every(names => names.join() === 'not-has-disabled:has-focus-visible:border-primary')).toBe(true)

      wrapper.unmount()
    }
  })

  it('does not submit when there are no questions', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [] } })

    await send(wrapper)

    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('shows an input under the options for a free text answer, and no option for it', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })
    const input = otherInput(wrapper)

    expect(radios(wrapper)).toHaveLength(3)
    expect(wrapper.findAll('[data-slot="label"]').map(label => label.text())).not.toContain('Other')
    expect(input.attributes('aria-label')).toBe('Other')
    expect(input.attributes('placeholder')).toBe('Type your answer')
    expect(wrapper.find(`[id="${input.attributes('aria-describedby')}"]`).text()).toBe('How should I approach this refactor?')
  })

  it('answers with the typed text, and clears the chosen option of a single choice', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })

    await radios(wrapper)[0]!.trigger('click')
    await otherInput(wrapper).setValue('  Ask me before each file ')

    expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Ask me before each file' }])

    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Ask me before each file' }]])
  })

  it('does not count an empty free text as an answer, and leaves the chosen option alone', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })

    await otherInput(wrapper).setValue('   ')

    expect(last(wrapper, 'update:modelValue')).toEqual([{}])

    await send(wrapper)

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.find('[data-slot="error"]').exists()).toBe(true)

    await radios(wrapper)[1]!.trigger('click')
    await otherInput(wrapper).setValue('  ')

    expect(checked(wrapper)).toEqual(['false', 'true', 'false'])
    expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'One module at a time' }])
  })

  it('clears the typed text when an option of a single choice is chosen, and answers with that option', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })

    await otherInput(wrapper).setValue('Ask me first')
    await radios(wrapper)[1]!.trigger('click')

    expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'One module at a time' }])
    expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('')
    expect(checked(wrapper)).toEqual(['false', 'true', 'false'])
  })

  it('puts the free text last in a multiple choice answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...multiple, other: true }] } })

    await otherInput(wrapper).setValue('The changelog')
    await checkboxes(wrapper)[1]!.trigger('click')

    expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false'])
    expect(last(wrapper, 'update:modelValue')).toEqual([{ context: ['tests', 'The changelog'] }])
    expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('The changelog')
  })

  it('works with v-model and follows a value set from outside', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple], modelValue: { approach: 'Rewrite it' } } })

    expect(checked(wrapper)).toEqual(['false', 'false', 'true'])

    await wrapper.setProps({ modelValue: { approach: 'Smallest safe change', context: ['docs'] } })

    expect(checked(wrapper)).toEqual(['true', 'false', 'false'])
    expect(checked(wrapper, 'checkbox')).toEqual(['false', 'false', 'true'])
  })

  it.each([
    ['answered', { answered: true }, 'Answered', true],
    ['dismissed', { dismissed: true }, 'Skipped', false],
    ['error', { error: true }, 'The answer could not be sent', false]
  ])('locks every control and removes the buttons when %s', async (_name, state, text, hidden) => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other, multiple], dismissible: true, modelValue: { approach: 'Rewrite it', context: ['tests'] } } })

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(true)

    await wrapper.setProps(state)

    const status = wrapper.find('[data-slot="status"]')

    expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    expect(wrapper.findAll('button').every(button => button.attributes('disabled') !== undefined)).toBe(true)
    expect(otherInput(wrapper).attributes('disabled')).toBe('')
    expect(status.exists()).toBe(!!text)
    expect(status.exists() ? status.text() : '').toBe(text)
    expect(status.exists() && status.classes().includes('sr-only')).toBe(hidden && !!text)

    await radios(wrapper)[0]!.trigger('click')
    await send(wrapper)

    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('keeps the chosen options marked at full contrast once answered, and leaves the others at the disabled opacity of Nuxt UI', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple], modelValue: { approach: 'Rewrite it', context: ['source', 'docs'] }, answered: true } })
    const opacity = (item: { classes: () => string[] }) => item.classes().filter(name => name.startsWith('opacity-'))
    const options = wrapper.findAll('[data-slot="item"]')

    expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
    expect(checked(wrapper, 'checkbox')).toEqual(['true', 'false', 'true'])
    expect(options.map(opacity)).toEqual([['opacity-75'], ['opacity-75'], ['opacity-100'], ['opacity-100'], ['opacity-75'], ['opacity-100']])
  })

  // A kept difference from Nuxt UI, for accessibility: the answer of a locked question stays readable
  it.each([
    ['answered', { answered: true }, ['opacity-75', 'opacity-75', 'opacity-100']],
    ['failed', { error: true }, ['opacity-75', 'opacity-75', 'opacity-100']],
    ['disabled and not locked', { disabled: true }, ['opacity-75', 'opacity-75', 'opacity-75']]
  ])('when %s, keeps full contrast for the chosen option only if the form is locked', async (_name, state, expected) => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single], modelValue: { approach: 'Rewrite it' }, ...state } })

    expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
    expect(wrapper.findAll('[data-slot="item"]').map(item => item.classes().filter(name => name.startsWith('opacity-')).join(' '))).toEqual(expected)
  })

  it('does not dim options before the answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, modelValue: { approach: 'Rewrite it' } } })

    expect(wrapper.findAll('[data-slot="item"]').some(item => item.classes().some(name => name.startsWith('opacity-')))).toBe(false)
  })

  it('shows a stored free text answer in the locked input', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other, { ...multiple, other: true }], modelValue: { approach: 'Ask me before each file', context: ['tests', 'The changelog'] }, answered: true } })
    const inputs = wrapper.findAll('input[type="text"]')

    expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false'])
    expect(inputs.map(input => (input.element as HTMLInputElement).value)).toEqual(['Ask me before each file', 'The changelog'])
    expect(inputs.map(input => input.attributes('disabled'))).toEqual(['', ''])
  })

  it('marks nothing when it was dismissed', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, dismissed: true } })

    expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    expect(wrapper.find('[data-slot="status"]').classes()).toContain('text-muted')
  })

  describe('what is marked once locked', () => {
    const both = { questions: [{ ...single, other: true }, { ...multiple, other: true }] }
    const marks = (wrapper: VueWrapper) => [checked(wrapper), checked(wrapper, 'checkbox'), wrapper.findAll('input[type="text"]').map(input => (input.element as HTMLInputElement).value)]

    it('marks nothing after a choice and then a skip, as when it is mounted skipped', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: both })
      const fresh = await mountSuspended(ChatQuestionnaire, { props: { ...both, dismissed: true } })

      await radios(wrapper)[1]!.trigger('click')
      await checkboxes(wrapper)[0]!.trigger('click')
      await checkboxes(wrapper).at(-1)!.trigger('click')
      await wrapper.findAll('input[type="text"]').at(-1)!.setValue('The changelog')

      expect(checked(wrapper)).toContain('true')

      await wrapper.setProps({ dismissed: true })

      expect(checked(wrapper)).not.toContain('true')
      expect(checked(wrapper, 'checkbox')).not.toContain('true')
      expect(marks(wrapper)).toEqual(marks(fresh))
      expect(wrapper.findAll('[data-slot="item"]').every(item => item.classes().includes('opacity-75') && !item.classes().includes('opacity-50'))).toBe(true)
    })

    it('marks nothing after a skip when the answers are a model that still holds the choice', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, modelValue: {} as ChatQuestionnaireAnswers } })

      await radios(wrapper)[1]!.trigger('click')
      await wrapper.setProps({ modelValue: { approach: 'One module at a time' }, dismissed: true })

      expect(checked(wrapper)).toEqual(['false', 'false', 'false'])

      await wrapper.setProps({ modelValue: { approach: 'Rewrite it' } })

      expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    })

    it('marks nothing when it is mounted skipped with answers', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, modelValue: { approach: 'Rewrite it' }, dismissed: true } })

      expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    })

    it('marks the choice again when the skip is taken back', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, modelValue: { approach: 'Rewrite it' }, dismissed: true } })

      await wrapper.setProps({ dismissed: false })

      expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
    })

    it('settles on its own answers when it is answered without a model', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...multiple, other: true }] } })

      await checkboxes(wrapper)[1]!.trigger('click')
      await otherInput(wrapper).setValue('The changelog ')
      await wrapper.setProps({ answered: true })

      expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false'])
      expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('The changelog')
    })

    it('keeps a typed answer in the input once answered, with no option marked', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, other: true }] } })

      await otherInput(wrapper).setValue('Ask me first')
      await wrapper.setProps({ answered: true, modelValue: { approach: 'Ask me first' } })

      expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
      expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('Ask me first')
    })
  })

  it('shows errorLabel in the error color, also over dismissed', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, error: true, dismissed: true, errorLabel: 'The connection was lost' } })
    const status = wrapper.find('[data-slot="status"]')

    expect(status.text()).toBe('The connection was lost')
    expect(status.classes()).toContain('text-error')
    expect(status.classes()).not.toContain('text-muted')
  })

  describe('several questions, one at a time', () => {
    const optional: ChatQuestionnaireQuestion = { name: 'notes', text: 'Anything to add?', options: ['No'], required: false, other: true }
    const steps = { questions: [single, multiple, optional] }

    it('shows the first question with a counter, and keeps the others in the page, hidden and inert', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: steps })
      const questions = wrapper.findAll('[data-slot="question"]')
      const progress = wrapper.find('[data-slot="progress"]')

      expect(shown(wrapper)).toEqual(['How should I approach this refactor?'])
      expect(progress.text()).toBe('Question 1 of 3')
      expect(progress.classes()).toEqual(expect.arrayContaining(['text-xs', 'font-medium', 'text-muted', 'tabular-nums']))
      expect(questions).toHaveLength(3)
      expect(questions.map(question => question.attributes('hidden') !== undefined)).toEqual([false, true, true])
      expect(questions.map(question => (question.element as HTMLElement).inert || question.attributes('inert') !== undefined)).toEqual([false, true, true])
    })

    it('names the group by the question that shows and describes it by the counter', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, defaultItem: 'context' } })
      const root = wrapper.find('[data-slot="root"]')

      expect(wrapper.find(`[id="${root.attributes('aria-labelledby')}"]`).text()).toBe('What should I read first?')
      expect(wrapper.find(`[id="${root.attributes('aria-describedby')}"]`).text()).toBe('Question 2 of 3')
    })

    it('shows Previous after the first question, Next before the last and Submit on the last, in that order with Skip', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, dismissible: true, defaultValue: { approach: 'Rewrite it', context: ['docs'] } } })
      const labels = () => actions(wrapper).map(button => button.text())

      expect(labels()).toEqual(['Next', 'Skip'])

      await action(wrapper, 'Next').trigger('click')

      expect(labels()).toEqual(['Previous', 'Next', 'Skip'])
      expect(action(wrapper, 'Previous').classes()).toEqual(expect.arrayContaining(['me-auto', 'bg-elevated']))
      expect(action(wrapper, 'Previous').classes()).not.toContain('ring-accented')
      expect(wrapper.findAllComponents(UButton).filter(button => ['Previous', 'Skip'].includes(button.text())).map(button => [button.props('color'), button.props('variant')])).toEqual([['neutral', 'soft'], ['neutral', 'soft']])
      // Skip is outlined as Previous is, as in the source
      expect(action(wrapper, 'Skip').classes().filter(name => name !== 'me-auto').sort()).toEqual(action(wrapper, 'Previous').classes().filter(name => name !== 'me-auto').sort())
      expect(wrapper.find('[data-slot="progress"]').text()).toBe('Question 2 of 3')

      await action(wrapper, 'Next').trigger('click')

      expect(labels()).toEqual(['Previous', 'Submit', 'Skip'])
      expect(shown(wrapper)).toEqual(['Anything to add?'])

      await action(wrapper, 'Previous').trigger('click')

      expect(shown(wrapper)).toEqual(['What should I read first?Select all that apply.'])
    })

    it('stays on a required question with no answer, says why and puts the focus on its first option', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: steps, attachTo: document.body })

      expect(wrapper.find('[data-slot="error"]').exists()).toBe(false)
      expect(action(wrapper, 'Next').attributes('disabled')).toBeUndefined()

      await action(wrapper, 'Next').trigger('click')

      const error = wrapper.find('[data-slot="error"]')

      expect(shown(wrapper)).toEqual(['How should I approach this refactor?'])
      expect(error.text()).toBe('Choose an answer to continue.')
      expect(wrapper.findAll('fieldset').find(fieldset => fieldset.attributes('aria-describedby') === error.attributes('id'))).toBeTruthy()
      expect(error.classes()).toContain('text-error')
      expect(document.activeElement).toBe(radios(wrapper)[0]!.element)
      expect(wrapper.emitted('update:item')).toBeUndefined()

      await radios(wrapper)[2]!.trigger('click')

      expect(wrapper.find('[data-slot="error"]').exists()).toBe(false)

      await action(wrapper, 'Next').trigger('click')

      expect(shown(wrapper)).toEqual(['What should I read first?Select all that apply.'])

      wrapper.unmount()
    })

    it('uses requiredLabel and progressLabel', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, requiredLabel: 'Une réponse est requise', progressLabel: '{current} / {total}', previousLabel: 'Retour', nextLabel: 'Suivant', defaultItem: 'context' } })

      await action(wrapper, 'Suivant').trigger('click')

      expect(wrapper.find('[data-slot="error"]').text()).toBe('Une réponse est requise')
      expect(wrapper.find('[data-slot="progress"]').text()).toBe('2 / 3')
      expect(actions(wrapper).map(button => button.text())).toEqual(['Retour', 'Suivant'])
    })

    it('moves on from a question that is not required with no answer', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, required: false }, multiple] } })

      await action(wrapper, 'Next').trigger('click')

      expect(shown(wrapper)).toEqual(['What should I read first?Select all that apply.'])
      expect(wrapper.find('[data-slot="error"]').exists()).toBe(false)
    })

    it('puts the focus on the fieldset of the question it moves to', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, defaultValue: { approach: 'Rewrite it' } }, attachTo: document.body })
      const fieldsets = wrapper.findAll('fieldset')

      await action(wrapper, 'Next').trigger('click')
      await nextTick()

      expect(document.activeElement).toBe(fieldsets[1]!.element)
      expect(fieldsets[1]!.attributes('tabindex')).toBe('-1')
      expect(fieldsets[1]!.classes()).toContain('focus:outline-none')

      await action(wrapper, 'Previous').trigger('click')
      await nextTick()

      expect(document.activeElement).toBe(fieldsets[0]!.element)

      wrapper.unmount()
    })

    it('starts on defaultItem and emits the name of each question it moves to', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, defaultItem: 'context', defaultValue: { context: ['docs'] } } })

      expect(shown(wrapper)).toEqual(['What should I read first?Select all that apply.'])

      await action(wrapper, 'Next').trigger('click')
      await action(wrapper, 'Previous').trigger('click')
      await action(wrapper, 'Previous').trigger('click')

      expect(wrapper.emitted('update:item')).toEqual([['notes'], ['context'], ['approach']])
    })

    it('shows the question the caller binds with item, and stays there until the caller moves', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, item: 'context', defaultValue: { context: ['docs'] } }, attachTo: document.body })

      await action(wrapper, 'Next').trigger('click')
      await nextTick()

      expect(wrapper.emitted('update:item')).toEqual([['notes']])
      expect(shown(wrapper)).toEqual(['What should I read first?Select all that apply.'])
      expect(document.activeElement).not.toBe(wrapper.findAll('fieldset')[2]!.element)

      await wrapper.setProps({ item: 'notes' })

      expect(shown(wrapper)).toEqual(['Anything to add?'])
      expect(wrapper.find('[data-slot="progress"]').text()).toBe('Question 3 of 3')

      wrapper.unmount()
    })

    it('shows the first question when item names none of them', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, item: 'gone' } })

      expect(shown(wrapper)).toEqual(['How should I approach this refactor?'])
    })

    it('moves on with Enter in the free text input, and submits on the last question', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other, optional] } })
      const inputs = wrapper.findAll('input[type="text"]')

      await inputs[0]!.setValue('Ask me first')
      await inputs[0]!.trigger('keydown', { key: 'Enter' })

      expect(shown(wrapper)).toEqual(['Anything to add?'])
      expect(wrapper.emitted('submit')).toBeUndefined()

      await inputs[1]!.trigger('keydown', { key: 'Enter' })

      expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Ask me first' }]])
    })

    it('disables Previous and Next with disabled', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, defaultItem: 'context', disabled: true } })

      expect(actions(wrapper).map(button => button.attributes('disabled'))).toEqual(['', ''])

      await action(wrapper, 'Previous').trigger('click')

      expect(wrapper.emitted('update:item')).toBeUndefined()
    })

    it.each([
      ['answered', { answered: true }],
      ['dismissed', { dismissed: true }],
      ['failed', { error: true }]
    ])('shows every question and no counter once %s, with the group named by all of them', async (_name, state) => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, defaultValue: { approach: 'Rewrite it' } } })

      await wrapper.setProps(state)

      expect(wrapper.find('[data-slot="root"]').attributes('aria-labelledby')!.split(' ')).toHaveLength(3)
      expect(shown(wrapper)).toHaveLength(3)
      expect(wrapper.findAll('[data-slot="question"]').some(question => question.attributes('inert') !== undefined || (question.element as HTMLElement).inert)).toBe(false)
      expect(wrapper.find('[data-slot="progress"]').exists()).toBe(false)
      expect(wrapper.find('[data-slot="root"]').attributes('aria-describedby')).toBeUndefined()
    })

    it('shows one question with no counter, no Previous and no Next', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props })

      expect(wrapper.find('[data-slot="progress"]').exists()).toBe(false)
      expect(actions(wrapper).map(button => button.text())).toEqual(['Submit'])
      expect(wrapper.find('[data-slot="question"]').attributes('hidden')).toBeUndefined()
    })

    it('gives the actions slot previous, next, index and total', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, {
        props: { ...steps, defaultValue: { approach: 'Rewrite it' } },
        slots: {
          actions: ({ previous, next, index, total }: { previous: () => void, next: () => void, index: number, total: number }) => [
            h('button', { type: 'button', onClick: previous }, 'Back'),
            h('button', { type: 'button', onClick: next }, `Step ${index + 1} of ${total}`)
          ]
        }
      })

      await actions(wrapper)[1]!.trigger('click')

      expect(actions(wrapper)[1]!.text()).toBe('Step 2 of 3')

      await actions(wrapper)[0]!.trigger('click')

      expect(actions(wrapper)[1]!.text()).toBe('Step 1 of 3')
    })
  })

  describe('shortcuts', () => {
    const letters = { questions: [single], shortcuts: 'letters' as const }
    const badges = (wrapper: VueWrapper) => wrapper.findAll('[data-slot="shortcut"]').map(badge => badge.text())
    const keysOf = (wrapper: VueWrapper, role = 'radio') => wrapper.findAll(`[role="${role}"]`).map(item => item.attributes('aria-keyshortcuts'))

    it('chooses the option of each key, in either case, and does not move on', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple], shortcuts: 'letters' as const } })

      await wrapper.trigger('keydown', { key: 'b' })

      expect(checked(wrapper)).toEqual(['false', 'true', 'false'])

      await wrapper.trigger('keydown', { key: 'C' })

      expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Rewrite it' }])
      expect(wrapper.emitted('update:item')).toBeUndefined()
      expect(wrapper.emitted('submit')).toBeUndefined()
    })

    it('uses 1 to 9 with numbers, and toggles the options of a multiple choice', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [multiple], shortcuts: 'numbers' as const } })

      expect(badges(wrapper)).toEqual(['1', '2', '3'])

      await wrapper.trigger('keydown', { key: '3' })
      await wrapper.trigger('keydown', { key: '1' })

      expect(last(wrapper, 'update:modelValue')).toEqual([{ context: ['source', 'docs'] }])

      await wrapper.trigger('keydown', { key: '3' })
      await wrapper.trigger('keydown', { key: 'a' })

      expect(last(wrapper, 'update:modelValue')).toEqual([{ context: ['source'] }])
      expect(checked(wrapper, 'checkbox')).toEqual(['true', 'false', 'false'])
    })

    it('gives a disabled option no key: the keys go to the enabled options in order', async () => {
      const question = { ...single, options: ['Smallest safe change', { label: 'One module at a time', disabled: true }, 'Rewrite it'] }
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [question], shortcuts: 'letters' as const } })

      expect(badges(wrapper)).toEqual(['A', 'B'])
      expect(keysOf(wrapper)).toEqual(['A', undefined, 'B'])

      await wrapper.trigger('keydown', { key: 'b' })

      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Rewrite it' }])

      await wrapper.trigger('keydown', { key: 'c' })

      expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    })

    it('does nothing while the reader types in the text input', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other], shortcuts: 'letters' as const } })

      await otherInput(wrapper).trigger('keydown', { key: 'a' })

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    })

    it.each([
      ['answered', { answered: true }],
      ['dismissed', { dismissed: true }],
      ['failed', { error: true }],
      ['streaming in', { loading: true }],
      ['disabled', { disabled: true }]
    ])('does nothing and shows no key once %s', async (_name, state) => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: letters })

      expect(badges(wrapper)).toEqual(['A', 'B', 'C'])
      expect(keysOf(wrapper)).toEqual(['A', 'B', 'C'])

      await wrapper.setProps(state)
      await wrapper.trigger('keydown', { key: 'a' })

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(badges(wrapper)).toEqual([])
      expect(keysOf(wrapper)).toEqual([undefined, undefined, undefined])
    })

    it('names the key of each option with aria-keyshortcuts, and shows it in a badge that is hidden from screen readers', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: letters })
      const badge = wrapper.find('[data-slot="shortcut"]')

      expect(keysOf(wrapper)).toEqual(['A', 'B', 'C'])
      expect(badge.element.tagName).toBe('KBD')
      expect(badge.attributes('aria-hidden')).toBe('true')
      expect(badge.classes()).toEqual(expect.arrayContaining(['ms-auto', 'inline-flex', 'h-5', 'min-w-[20px]', 'rounded-sm', 'px-1', 'text-[11px]', 'font-medium', 'font-sans', 'uppercase', 'ring', 'ring-inset', 'ring-accented']))
      expect(badge.classes().filter(name => ['size-5', 'translate-y-0.5', 'rounded-lg', 'font-mono', 'border'].includes(name))).toEqual([])
      expect(wrapper.findComponent(UKbd).props('value')).toBe('A')
      expect(wrapper.find('fieldset [data-slot="label"]').classes()).toContain('flex')
      expect(wrapper.find('fieldset [data-slot="label"]').text()).toContain('Smallest safe change')
    })

    it('ignores a key held with a modifier, so the shortcuts of the browser keep working', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: letters })

      await wrapper.trigger('keydown', { key: 'a', ctrlKey: true })
      await wrapper.trigger('keydown', { key: 'a', metaKey: true })
      await wrapper.trigger('keydown', { key: 'a', altKey: true })

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('gives keys to the question that shows only, and moves them with it', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple], shortcuts: 'letters' as const, defaultValue: { approach: 'Rewrite it' } } })

      expect(keysOf(wrapper)).toEqual(['A', 'B', 'C'])
      expect(keysOf(wrapper, 'checkbox')).toEqual([undefined, undefined, undefined])

      await action(wrapper, 'Next').trigger('click')
      await nextTick()

      expect(keysOf(wrapper)).toEqual([undefined, undefined, undefined])
      expect(keysOf(wrapper, 'checkbox')).toEqual(['A', 'B', 'C'])

      await wrapper.trigger('keydown', { key: 'a' })

      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Rewrite it', context: ['source'] }])
    })

    it('has no keys without the prop, and none in the buttons variant', async () => {
      const without = await mountSuspended(ChatQuestionnaire, { props })
      const buttons = await mountSuspended(ChatQuestionnaire, { props: { ...letters, variant: 'buttons' as const } })

      await without.trigger('keydown', { key: 'a' })
      await buttons.trigger('keydown', { key: 'a' })

      expect(badges(without)).toEqual([])
      expect(keysOf(without)).toEqual([undefined, undefined, undefined])
      expect(without.find('fieldset [data-slot="label"]').classes()).not.toContain('flex')
      expect(badges(buttons)).toEqual([])
      expect(without.emitted('update:modelValue')).toBeUndefined()
      expect(buttons.emitted('submit')).toBeUndefined()
    })
  })

  it('shows Skip only with dismissible, and emits dismiss', async () => {
    const without = await mountSuspended(ChatQuestionnaire, { props })
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, dismissible: true } })
    const buttons = wrapper.findAll('[data-slot="actions"] button')

    expect(without.findAll('[data-slot="actions"] button').map(button => button.text())).toEqual(['Submit'])
    expect(buttons.map(button => button.text())).toEqual(['Submit', 'Skip'])
    expect(buttons[1]!.attributes('type')).toBe('button')

    await buttons[1]!.trigger('click')

    expect(wrapper.emitted('dismiss')).toEqual([[]])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('disables the controls and the buttons with disabled, and keeps the buttons', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, dismissible: true, disabled: true, modelValue: { approach: 'Rewrite it' } } })

    expect(wrapper.findAll('[data-slot="actions"] button').map(button => button.attributes('disabled'))).toEqual(['', ''])
    expect(radios(wrapper).every(radio => radio.attributes('disabled') !== undefined)).toBe(true)

    await send(wrapper)
    await wrapper.findAll('[data-slot="actions"] button')[1]!.trigger('click')

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('dismiss')).toBeUndefined()
  })

  it.each([
    ['URadioGroup', URadioGroup, single],
    ['UCheckboxGroup', UCheckboxGroup, { ...single, multiple: true }]
  ])('dims a disabled option exactly as %s does, and no further', async (_name, group, question) => {
    const classes = (wrapper: VueWrapper, slot: string) => wrapper.findAll(`fieldset [data-slot="${slot}"]`).map(element => [...element.classes()].sort())
    const upstream = await mountSuspended(group, { props: { items: question.options as string[], disabled: true, legend: question.text, variant: 'card' } }) as VueWrapper
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [question], disabled: true } })

    for (const slot of ['item', 'label', 'base']) {
      expect(classes(wrapper, slot)).toEqual(classes(upstream, slot))
    }

    expect(wrapper.find('fieldset').classes().filter(name => name !== 'focus:outline-none').sort()).toEqual([...upstream.find('fieldset').classes()].sort())
    expect([...wrapper.find('legend').classes()].sort()).toEqual([...upstream.find('legend').classes()].sort())
    expect(classes(wrapper, 'item').every(item => item.includes('p-3.5') && !item.includes('px-3'))).toBe(true)
    expect(classes(wrapper, 'item').every(item => item.includes('opacity-75'))).toBe(true)
    expect(classes(wrapper, 'label').every(label => label.includes('text-default') && label.includes('cursor-not-allowed'))).toBe(true)
  })

  it('gives the actions slot submit, dismiss and valid', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, {
      props,
      slots: {
        actions: ({ submit, dismiss, valid }: { submit: () => void, dismiss: () => void, valid: boolean }) => [
          h('button', { type: 'button', onClick: dismiss }, 'Later'),
          h('button', { type: 'button', disabled: !valid, onClick: submit }, 'Send')
        ]
      }
    })
    const buttons = () => wrapper.findAll('[data-slot="actions"] button')

    expect(buttons().map(button => button.text())).toEqual(['Later', 'Send'])
    expect(buttons()[1]!.attributes('disabled')).toBe('')

    await radios(wrapper)[2]!.trigger('click')
    await buttons()[1]!.trigger('click')
    await buttons()[0]!.trigger('click')

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Rewrite it' }]])
    expect(wrapper.emitted('dismiss')).toEqual([[]])
  })

  describe('while the questions stream in', () => {
    const steps = { questions: [single, multiple, other] }

    it('keeps the step view with every control and every button disabled, and does not answer', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, dismissible: true, loading: true } })

      expect(wrapper.find('[data-slot="progress"]').text()).toBe('Question 1 of 3')
      expect(wrapper.findAll('[data-slot="question"]').map(question => question.attributes('hidden') !== undefined)).toEqual([false, true, true])
      expect(wrapper.find('[data-slot="root"]').attributes('aria-labelledby')!.split(' ')).toHaveLength(1)
      expect(wrapper.findAll('[data-slot="actions"] button').map(button => button.text())).toEqual(['Next', 'Skip'])
      expect(wrapper.findAll('button').every(button => button.attributes('disabled') !== undefined)).toBe(true)

      await radios(wrapper)[0]!.trigger('click')
      await wrapper.find('[data-slot="actions"] button').trigger('click')

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      expect(wrapper.emitted('update:item')).toBeUndefined()
      expect(wrapper.emitted('dismiss')).toBeUndefined()
    })

    it('renders the same question, counter and buttons when the stream ends, so the height does not jump', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...steps, dismissible: true, loading: true } })
      const shape = () => ({
        progress: wrapper.find('[data-slot="progress"]').text(),
        hidden: wrapper.findAll('[data-slot="question"]').map(question => question.attributes('hidden') !== undefined),
        buttons: wrapper.findAll('[data-slot="actions"] button').map(button => button.text())
      })
      const streaming = shape()

      await wrapper.setProps({ loading: false })

      expect(shape()).toEqual(streaming)
      expect(wrapper.findAll('[data-slot="actions"] button').map(button => button.attributes('disabled'))).toEqual([undefined, undefined])
    })

    it('counts the questions as they come, and shows Submit while there is one', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single], loading: true } })

      expect(wrapper.find('[data-slot="progress"]').exists()).toBe(false)
      expect(wrapper.findAll('[data-slot="actions"] button').map(button => [button.text(), button.attributes('disabled')])).toEqual([['Submit', '']])

      await wrapper.setProps({ questions: [single, multiple] })

      expect(wrapper.find('[data-slot="progress"]').text()).toBe('Question 1 of 2')
      expect(wrapper.findAll('[data-slot="actions"] button').map(button => [button.text(), button.attributes('disabled')])).toEqual([['Next', '']])
    })

    it('has no actions row in the buttons variant, which has none once it is ready', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single], variant: 'buttons', loading: true } })

      expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
    })
  })

  it('shows the questions that have streamed in while loading, and takes more as they come', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single], loading: true } })

    expect(wrapper.findAll('fieldset')).toHaveLength(1)

    await wrapper.setProps({ questions: [single, multiple] })
    await wrapper.setProps({ loading: false })

    expect(wrapper.findAll('fieldset')).toHaveLength(2)
    expect(action(wrapper, 'Next').exists()).toBe(true)

    await radios(wrapper)[0]!.trigger('click')
    await checkboxes(wrapper)[0]!.trigger('click')

    expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Smallest safe change', context: ['source'] }])
  })

  describe('variant buttons', () => {
    const buttonProps = { ...props, variant: 'buttons' as const }
    const options = (wrapper: VueWrapper) => wrapper.findAll('[data-slot="options"] button')

    it('renders one button per option in a named group, with no Submit', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: buttonProps })
      const group = wrapper.find('[role="group"]')

      expect(options(wrapper).map(button => button.text())).toEqual(['Smallest safe change', 'One module at a time', 'Rewrite it'])
      expect(wrapper.find(`[id="${group.attributes('aria-labelledby')}"]`).text()).toBe('How should I approach this refactor?')
      expect(radios(wrapper)).toHaveLength(0)
      expect(wrapper.find('[data-slot="actions"]').exists()).toBe(false)
      expect(options(wrapper).every(button => button.attributes('aria-pressed') === undefined)).toBe(true)
    })

    it('shows its options as plain neutral outline buttons of Nuxt UI, with no class of its own on them', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: buttonProps })
      const plain = await mountSuspended(UButton, { props: { color: 'neutral', variant: 'outline' }, slots: { default: () => 'Rewrite it' } })

      expect(wrapper.find('[data-slot="options"]').classes()).toEqual(expect.arrayContaining(['flex', 'flex-wrap', 'gap-1.5']))
      expect(wrapper.find('[data-slot="legend"]').classes()).toEqual(expect.arrayContaining(['mb-1', 'block', 'font-medium', 'text-default']))

      for (const button of options(wrapper)) {
        expect([...button.classes()].sort()).toEqual([...plain.find('button').classes()].sort())
      }
    })

    it.each([
      [undefined, 'bg-primary'],
      ['success' as const, 'bg-success'],
      ['neutral' as const, 'bg-inverted']
    ])('marks the chosen button as a solid button in the color %s, and leaves the others outlined', async (color, expected) => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...buttonProps, color, modelValue: { approach: 'Rewrite it' }, answered: true } })
      const buttons = wrapper.findAllComponents(UButton)
      const [other, , chosen] = options(wrapper)

      expect(buttons.map(button => button.props('variant'))).toEqual(['outline', 'outline', 'solid'])
      expect(buttons.map(button => button.props('color'))).toEqual(['neutral', 'neutral', color])
      expect(chosen!.classes()).toEqual(expect.arrayContaining([expected, 'text-inverted']))
      expect(other!.classes()).toEqual(expect.arrayContaining(['ring', 'ring-accented', 'bg-default']))
    })

    it('wraps a long label, where the label of a button would cut it short', async () => {
      const long = 'Refactor one module at a time, starting with the ones that have the most tests, and stop after each one for a review'
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { variant: 'buttons' as const, questions: [{ ...single, options: [long, 'Rewrite it'] }] } })
      const button = options(wrapper)[0]!

      expect(button.text()).toBe(long)
      expect(button.find('.truncate').exists()).toBe(false)
      expect(button.element.children).toHaveLength(0)
      expect(button.classes().some(name => name.startsWith('whitespace-') || name === 'truncate')).toBe(false)
    })

    it('answers on click', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: buttonProps })

      await options(wrapper)[1]!.trigger('click')

      expect(wrapper.emitted('update:modelValue')).toEqual([[{ approach: 'One module at a time' }]])
      expect(wrapper.emitted('submit')).toEqual([[{ approach: 'One module at a time' }]])
    })

    it('locks the buttons and keeps the chosen one marked once answered', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: buttonProps })

      await options(wrapper)[2]!.trigger('click')
      await wrapper.setProps({ answered: true, modelValue: { approach: 'Rewrite it' } })

      expect(options(wrapper).map(button => button.attributes('disabled'))).toEqual(['', '', ''])
      expect(options(wrapper).map(button => button.attributes('aria-pressed'))).toEqual(['false', 'false', 'true'])
      expect(options(wrapper)[2]!.classes()).toEqual(expect.arrayContaining(['bg-primary', 'opacity-100']))
      expect(options(wrapper)[0]!.classes()).toContain('disabled:opacity-75')
      expect(options(wrapper)[0]!.classes().filter(name => name.includes('opacity-50'))).toEqual([])
      expect(options(wrapper)[0]!.classes()).not.toContain('bg-primary')

      await options(wrapper)[0]!.trigger('click')

      expect(wrapper.emitted('submit')).toHaveLength(1)
    })

    it('shows Skip with dismissible', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...buttonProps, dismissible: true } })

      expect(wrapper.findAll('[data-slot="actions"] button').map(button => button.text())).toEqual(['Skip'])
    })

    it.each([
      ['more than one question', [single, multiple]],
      ['a multiple choice', [multiple]],
      ['a free text option', [other]]
    ])('falls back to the form for %s', async (_name, questions) => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions, variant: 'buttons' as const } })

      expect(wrapper.findAll('fieldset')).toHaveLength(questions.length)
      expect(action(wrapper, questions.length > 1 ? 'Next' : 'Submit').exists()).toBe(true)
    })
  })

  describe('the answers as a model', () => {
    const questions = [{ ...single, other: true }, { ...multiple, other: true }]

    it('does not move when modelValue is given and the caller does not change it', async () => {
      const modelValue: ChatQuestionnaireAnswers = { approach: 'Rewrite it', context: ['tests'] }
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions, modelValue } })

      await radios(wrapper)[0]!.trigger('click')
      await checkboxes(wrapper)[0]!.trigger('click')
      await checkboxes(wrapper)[1]!.trigger('click')

      expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
      expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false'])
      expect(wrapper.emitted('update:modelValue')).toEqual([
        [{ approach: 'Smallest safe change', context: ['tests'] }],
        [{ approach: 'Rewrite it', context: ['source', 'tests'] }],
        [{ approach: 'Rewrite it' }]
      ])
      expect(modelValue).toEqual({ approach: 'Rewrite it', context: ['tests'] })
    })

    it('does not move from empty either, and then submits the empty model', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, required: false }], modelValue: {} as ChatQuestionnaireAnswers } })

      await radios(wrapper)[1]!.trigger('click')
      await send(wrapper)

      expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
      expect(wrapper.emitted('submit')).toEqual([[{}]])
    })

    it('follows the caller: each change it is given back is what shows', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions, 'modelValue': {} as ChatQuestionnaireAnswers, 'onUpdate:modelValue': (value: ChatQuestionnaireAnswers) => wrapper.setProps({ modelValue: value }) } })

      await radios(wrapper)[1]!.trigger('click')
      await checkboxes(wrapper)[2]!.trigger('click')
      await wrapper.findAll('input[type="text"]')[1]!.setValue('The changelog')

      expect(checked(wrapper)).toEqual(['false', 'true', 'false'])
      expect(checked(wrapper, 'checkbox')).toEqual(['false', 'false', 'true'])
      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'One module at a time', context: ['docs', 'The changelog'] }])
    })

    it('keeps the answers itself when no modelValue is given, starting from defaultValue', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions, defaultValue: { approach: 'Rewrite it' } } })

      expect(checked(wrapper)).toEqual(['false', 'false', 'true'])

      await radios(wrapper)[0]!.trigger('click')

      expect(checked(wrapper)).toEqual(['true', 'false', 'false'])
      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Smallest safe change' }])
    })

    it('keeps the spaces of a typed answer while it is typed, and sends it trimmed', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, other: true }] } })

      await otherInput(wrapper).setValue('Ask me ')

      expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('Ask me ')
      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Ask me' }])
    })

    it('takes the typed answer out of a multiple choice when the text is cleared', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...multiple, other: true }] } })

      await otherInput(wrapper).setValue('The changelog')
      await checkboxes(wrapper)[1]!.trigger('click')

      expect(last(wrapper, 'update:modelValue')).toEqual([{ context: ['tests', 'The changelog'] }])

      await otherInput(wrapper).setValue('')

      expect(last(wrapper, 'update:modelValue')).toEqual([{ context: ['tests'] }])
      expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false'])
    })

    it('shows an answer that arrives from outside, over what was being typed', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, other: true }], modelValue: {} as ChatQuestionnaireAnswers } })

      await otherInput(wrapper).setValue('Ask me')
      await wrapper.setProps({ modelValue: { approach: 'Do it all at once' } })

      expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('Do it all at once')
      expect(checked(wrapper)).toEqual(['false', 'false', 'false'])
    })
  })

  it('sets no color and no size of its own, so each control takes the default of its theme', async () => {
    const questions = [{ ...single, other: true }, multiple]
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions, dismissible: true } })
    const buttons = await mountSuspended(ChatQuestionnaire, { props: { ...props, variant: 'buttons' as const, modelValue: { approach: 'Rewrite it' } } })
    const controls = [URadioGroup, UCheckboxGroup, UInput, UButton].flatMap(control => [...wrapper.findAllComponents(control), ...buttons.findAllComponents(control)] as VueWrapper[])
    const given = (control: VueWrapper) => control.props() as { color?: string, size?: string, label?: string }

    expect(controls.length).toBe(8)
    expect(controls.map(control => given(control).size)).toEqual(controls.map(() => undefined))
    // Skip and the option buttons that are not chosen are neutral by design. The chosen button and everything else are left to the theme
    expect(controls.filter(control => given(control).color !== undefined).map(control => [control.text(), given(control).color])).toEqual([['Skip', 'neutral'], ['Smallest safe change', 'neutral'], ['One module at a time', 'neutral']])
  })

  it('passes color and size to every control', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, other: true }, multiple], color: 'success' as const, size: 'xs' as const } })
    const controls = [URadioGroup, UCheckboxGroup, UInput, UButton].flatMap(control => wrapper.findAllComponents(control) as VueWrapper[])

    expect(controls.map(control => control.props())).toEqual(controls.map(() => expect.objectContaining({ color: 'success', size: 'xs' })))
  })

  describe('status text', () => {
    const status = (wrapper: VueWrapper) => wrapper.find('[data-slot="status"]')

    it.each([
      ['waiting', {}],
      ['answered', { answered: true }],
      ['dismissed', { dismissed: true }],
      ['failed', { error: true }],
      ['loading', { loading: true }]
    ])('has no live region of its own when %s', async (_name, state) => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props })

      await wrapper.setProps(state)

      expect(wrapper.find('[role="status"], [role="alert"], [role="log"], [aria-live]').exists()).toBe(false)
    })

    it('renders no status element while it waits', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props })

      expect(status(wrapper).exists()).toBe(false)
    })

    it('adds answeredLabel as hidden text once answered, and keeps it', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props })
      const mounted = await mountSuspended(ChatQuestionnaire, { props: { ...props, answered: true } })

      await wrapper.setProps({ answered: true, modelValue: { approach: 'Rewrite it' } })

      expect(status(wrapper).text()).toBe('Answered')
      expect(status(wrapper).classes()).toContain('sr-only')
      expect(status(mounted).text()).toBe('Answered')
      expect(wrapper.text().split('Answered').length - 1).toBe(1)
    })

    it('uses answeredLabel, and renders nothing when it is empty', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, answered: true, answeredLabel: 'Envoyé' } })
      const silent = await mountSuspended(ChatQuestionnaire, { props: { ...props, answered: true, answeredLabel: '' } })

      expect(status(wrapper).text()).toBe('Envoyé')
      expect(status(silent).exists()).toBe(false)
    })

    it('removes the text when the questions are asked again', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, answered: true } })

      await wrapper.setProps({ answered: false })

      expect(status(wrapper).exists()).toBe(false)
    })

    it.each([
      ['dismissedLabel', { dismissed: true }, 'Skipped'],
      ['errorLabel', { error: true }, 'The answer could not be sent']
    ])('shows %s as visible text', async (_name, state, text) => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props })

      await wrapper.setProps(state)

      expect(status(wrapper).text()).toBe(text)
      expect(status(wrapper).classes()).not.toContain('sr-only')
    })
  })

  it('moves the focus to the form when it locks while the focus is inside', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, modelValue: { approach: 'Rewrite it' } }, attachTo: document.body })

    ;(submitButton(wrapper).element as HTMLElement).focus()

    await wrapper.setProps({ answered: true })
    await nextTick()

    expect(document.activeElement).toBe(wrapper.element)
    expect(wrapper.attributes('tabindex')).toBe('-1')

    await wrapper.trigger('blur')

    expect(wrapper.attributes('tabindex')).toBeUndefined()

    wrapper.unmount()
  })

  it('moves the focus to the questions when the buttons variant locks after a click on an option', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, variant: 'buttons' as const }, attachTo: document.body })
    const option = wrapper.findAll('[data-slot="options"] button')[1]!

    ;(option.element as HTMLElement).focus()
    await option.trigger('click')
    await wrapper.setProps({ answered: true, modelValue: { approach: 'One module at a time' } })
    await nextTick()

    expect(document.activeElement).toBe(wrapper.element)
    expect(wrapper.attributes('tabindex')).toBe('-1')

    wrapper.unmount()
  })

  it('emits submit for each click in the buttons variant until the caller locks it, each with the option clicked', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, variant: 'buttons' as const } })
    const options = wrapper.findAll('[data-slot="options"] button')

    await options[0]!.trigger('click')
    await options[2]!.trigger('click')

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Smallest safe change' }], [{ approach: 'Rewrite it' }]])

    await wrapper.setProps({ answered: true })
    await options[1]!.trigger('click')

    expect(wrapper.emitted('submit')).toHaveLength(2)
  })

  it('emits submit for each click on Submit until the caller locks it', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, defaultValue: { approach: 'Rewrite it' } } })

    await send(wrapper)
    await send(wrapper)

    expect(wrapper.emitted('submit')).toHaveLength(2)

    await wrapper.setProps({ answered: true })
    await send(wrapper)

    expect(wrapper.emitted('submit')).toHaveLength(2)
  })

  it('submits on Enter in the free text input, once the answers are valid', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] }, attachTo: document.body })
    const input = otherInput(wrapper)
    const enter = () => input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))

    ;(input.element as HTMLElement).focus()
    enter()
    await nextTick()

    expect(wrapper.emitted('submit')).toBeUndefined()

    await input.setValue('Ask me first')
    enter()
    await nextTick()

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Ask me first' }]])

    input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }))
    await nextTick()

    expect(wrapper.emitted('submit')).toHaveLength(1)

    wrapper.unmount()
  })

  it('leaves the focus alone when it locks while the focus is elsewhere', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props, attachTo: document.body })

    await wrapper.setProps({ answered: true })
    await nextTick()

    expect(wrapper.attributes('tabindex')).toBeUndefined()

    wrapper.unmount()
  })

  it.each([
    ['waiting', { props: { questions: [other, multiple], dismissible: true } }],
    ['answered', { props: { questions: [other, multiple], modelValue: { approach: 'Ask me first', context: ['tests'] }, answered: true } }],
    ['dismissed', { props: { ...props, dismissed: true } }],
    ['failed', { props: { ...props, error: true } }],
    ['buttons', { props: { ...props, variant: 'buttons' as const } }],
    ['buttons answered', { props: { ...props, variant: 'buttons' as const, modelValue: { approach: 'Rewrite it' }, answered: true } }]
  ])('passes accessibility tests when %s', async (_name, options) => {
    const wrapper = await mountSuspended(ChatQuestionnaire, options)

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })
})
