import { describe, it, expect } from 'vitest'
import { h, nextTick } from 'vue'
import { axe } from 'vitest-axe'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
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
  const submitButton = (wrapper: VueWrapper) => wrapper.find('[data-slot="actions"] button')
  // A click on Submit, which does nothing while it is disabled or gone
  const send = async (wrapper: VueWrapper) => {
    if (submitButton(wrapper).exists()) await submitButton(wrapper).trigger('click')
  }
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
    expect(wrapper.attributes('aria-labelledby')!.split(' ').map(id => wrapper.find(`[id="${id}"]`).text())).toEqual(['How should I approach this refactor?', 'What should I read first?'])
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.findAll('button[type="submit"]')).toHaveLength(0)
    expect(radios(wrapper)).toHaveLength(3)
    expect(checkboxes(wrapper)).toHaveLength(3)
    expect(wrapper.findAll('fieldset')).toHaveLength(2)
    expect(legends[0]!.text()).toBe('How should I approach this refactor?')
    expect(legends[1]!.text()).toContain('What should I read first?')
    expect(legends[1]!.find('[data-slot="description"]').text()).toBe('Select all that apply.')
    expect(wrapper.text()).toContain('The existing specs.')
  })

  it('keeps Submit disabled until every required question has an answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple] } })

    expect(submitButton(wrapper).attributes('disabled')).toBe('')

    await radios(wrapper)[1]!.trigger('click')

    expect(submitButton(wrapper).attributes('disabled')).toBe('')

    await checkboxes(wrapper)[2]!.trigger('click')

    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined()
  })

  it('does not wait for a question that is not required', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, { ...multiple, required: false }] } })

    await radios(wrapper)[0]!.trigger('click')

    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined()

    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Smallest safe change' }]])
  })

  it('submits an empty answer when nothing is chosen and no question is required', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, required: false }, { ...multiple, required: false, other: true }] } })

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

  it('does not submit while a required answer is missing', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props })

    await send(wrapper)

    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('adds a last option with an input for a free text answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })
    const input = otherInput(wrapper)

    expect(radios(wrapper)).toHaveLength(4)
    expect(wrapper.findAll('[data-slot="label"]').at(-2)!.text()).toBe('Other')
    expect(input.attributes('aria-label')).toBe('Other')
    expect(input.attributes('placeholder')).toBe('Type your answer')
    expect(wrapper.find(`[id="${input.attributes('aria-describedby')}"]`).text()).toBe('How should I approach this refactor?')
  })

  it('chooses the free text option when the reader types, and answers with the text', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })

    await radios(wrapper)[0]!.trigger('click')
    await otherInput(wrapper).setValue('  Ask me before each file ')

    expect(checked(wrapper)).toEqual(['false', 'false', 'false', 'true'])
    expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Ask me before each file' }])

    await send(wrapper)

    expect(wrapper.emitted('submit')).toEqual([[{ approach: 'Ask me before each file' }]])
  })

  it('does not count an empty free text as an answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })

    await radios(wrapper)[3]!.trigger('click')

    expect(last(wrapper, 'update:modelValue')).toEqual([{}])
    expect(submitButton(wrapper).attributes('disabled')).toBe('')

    await otherInput(wrapper).setValue('   ')

    expect(submitButton(wrapper).attributes('disabled')).toBe('')
  })

  it('keeps the typed text when another option is chosen, and answers with that option', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] } })

    await otherInput(wrapper).setValue('Ask me first')
    await radios(wrapper)[1]!.trigger('click')

    expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'One module at a time' }])
    expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('Ask me first')
  })

  it('puts the free text last in a multiple choice answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...multiple, other: true }] } })

    await otherInput(wrapper).setValue('The changelog')
    await checkboxes(wrapper)[1]!.trigger('click')

    expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false', 'true'])
    expect(last(wrapper, 'update:modelValue')).toEqual([{ context: ['tests', 'The changelog'] }])
  })

  it('moves the focus to the input when the free text option is chosen with the pointer, not with the keyboard', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other] }, attachTo: document.body })

    await wrapper.trigger('keydown', { key: 'ArrowDown' })
    await radios(wrapper)[3]!.trigger('click')
    await nextTick()

    expect(document.activeElement).not.toBe(otherInput(wrapper).element)

    await radios(wrapper)[0]!.trigger('click')
    await wrapper.trigger('pointerdown')
    await radios(wrapper)[3]!.trigger('click')
    await nextTick()

    expect(document.activeElement).toBe(otherInput(wrapper).element)

    wrapper.unmount()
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
    ['error', { error: true }, 'The answer could not be sent', false],
    ['loading', { loading: true }, '', true]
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

  it('keeps the chosen options marked and dims the others once answered', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single, multiple], modelValue: { approach: 'Rewrite it', context: ['source', 'docs'] }, answered: true } })
    const opacity = (item: { classes: () => string[] }) => item.classes().filter(name => name.startsWith('opacity-'))
    const options = wrapper.findAll('[data-slot="item"]')

    expect(checked(wrapper)).toEqual(['false', 'false', 'true'])
    expect(checked(wrapper, 'checkbox')).toEqual(['true', 'false', 'true'])
    expect(options.map(opacity)).toEqual([['opacity-50'], ['opacity-50'], ['opacity-100'], ['opacity-100'], ['opacity-50'], ['opacity-100']])
  })

  it('does not dim options before the answer', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { ...props, modelValue: { approach: 'Rewrite it' } } })

    expect(wrapper.findAll('[data-slot="item"]').some(item => item.classes().some(name => name.startsWith('opacity-')))).toBe(false)
  })

  it('shows a stored free text answer in the locked input', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [other, { ...multiple, other: true }], modelValue: { approach: 'Ask me before each file', context: ['tests', 'The changelog'] }, answered: true } })
    const inputs = wrapper.findAll('input[type="text"]')

    expect(checked(wrapper)).toEqual(['false', 'false', 'false', 'true'])
    expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false', 'true'])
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
      expect(wrapper.findAll('[data-slot="item"]').every(item => item.classes().includes('opacity-50'))).toBe(true)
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

    it('unmarks Other when it was ticked with nothing typed, as the answer that was sent does not hold it', async () => {
      const questions = [{ ...multiple, other: true }]
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions } })

      await checkboxes(wrapper)[0]!.trigger('click')
      await checkboxes(wrapper).at(-1)!.trigger('click')
      await send(wrapper)

      const sent = last(wrapper, 'submit')![0] as ChatQuestionnaireAnswers

      expect(sent).toEqual({ context: ['source'] })
      expect(checked(wrapper, 'checkbox').at(-1)).toBe('true')

      await wrapper.setProps({ answered: true, modelValue: sent })

      const fresh = await mountSuspended(ChatQuestionnaire, { props: { questions, answered: true, modelValue: sent } })

      expect(checked(wrapper, 'checkbox').at(-1)).toBe('false')
      expect(marks(wrapper)).toEqual(marks(fresh))
    })

    it('settles on its own answers when it is answered without a model', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...multiple, other: true }] } })

      await checkboxes(wrapper)[1]!.trigger('click')
      await checkboxes(wrapper).at(-1)!.trigger('click')
      await wrapper.setProps({ answered: true })

      expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false', 'false'])
    })

    it('keeps a typed answer marked once answered', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, other: true }] } })

      await radios(wrapper).at(-1)!.trigger('click')
      await otherInput(wrapper).setValue('Ask me first')
      await wrapper.setProps({ answered: true, modelValue: { approach: 'Ask me first' } })

      expect(checked(wrapper).at(-1)).toBe('true')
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
    const classes = (wrapper: VueWrapper, slot: string) => wrapper.findAll(`fieldset [data-slot="${slot}"]`).map(element => element.classes().sort())
    const upstream = await mountSuspended(group, { props: { items: question.options as string[], disabled: true, legend: question.text } }) as VueWrapper
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [question], disabled: true } })

    for (const slot of ['item', 'label', 'base', 'legend']) {
      expect(classes(wrapper, slot)).toEqual(classes(upstream, slot))
    }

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

  it('shows the questions that have streamed in while loading, and takes more as they come', async () => {
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [single], loading: true } })

    expect(wrapper.findAll('fieldset')).toHaveLength(1)

    await wrapper.setProps({ questions: [single, multiple] })
    await wrapper.setProps({ loading: false })

    expect(wrapper.findAll('fieldset')).toHaveLength(2)
    expect(submitButton(wrapper).exists()).toBe(true)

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
      expect(options(wrapper)[0]!.classes()).toContain('opacity-50')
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
      expect(submitButton(wrapper).exists()).toBe(true)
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

      expect(checked(wrapper)).toEqual(['false', 'false', 'true', 'false'])
      expect(checked(wrapper, 'checkbox')).toEqual(['false', 'true', 'false', 'false'])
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

      expect(checked(wrapper)).toEqual(['false', 'true', 'false', 'false'])
      expect(checked(wrapper, 'checkbox')).toEqual(['false', 'false', 'true', 'true'])
      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'One module at a time', context: ['docs', 'The changelog'] }])
    })

    it('keeps the answers itself when no modelValue is given, starting from defaultValue', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions, defaultValue: { approach: 'Rewrite it' } } })

      expect(checked(wrapper)).toEqual(['false', 'false', 'true', 'false'])

      await radios(wrapper)[0]!.trigger('click')

      expect(checked(wrapper)).toEqual(['true', 'false', 'false', 'false'])
      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Smallest safe change' }])
    })

    it('keeps the spaces of a typed answer while it is typed, and sends it trimmed', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, other: true }] } })

      await otherInput(wrapper).setValue('Ask me ')

      expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('Ask me ')
      expect(last(wrapper, 'update:modelValue')).toEqual([{ approach: 'Ask me' }])
      expect(checked(wrapper).at(-1)).toBe('true')
    })

    it('keeps the typed text when the free text option is unticked, and sends it again when it is ticked again', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...multiple, other: true }] } })

      await otherInput(wrapper).setValue('The changelog')
      await checkboxes(wrapper).at(-1)!.trigger('click')

      expect(last(wrapper, 'update:modelValue')).toEqual([{}])
      expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('The changelog')

      await checkboxes(wrapper).at(-1)!.trigger('click')

      expect(last(wrapper, 'update:modelValue')).toEqual([{ context: ['The changelog'] }])
    })

    it('shows an answer that arrives from outside, over what was being typed', async () => {
      const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions: [{ ...single, other: true }], modelValue: {} as ChatQuestionnaireAnswers } })

      await otherInput(wrapper).setValue('Ask me')
      await wrapper.setProps({ modelValue: { approach: 'Do it all at once' } })

      expect((otherInput(wrapper).element as HTMLInputElement).value).toBe('Do it all at once')
      expect(checked(wrapper).at(-1)).toBe('true')
    })
  })

  it('focuses the input of the question whose free text option was chosen, and has no attribute of its own to find it', async () => {
    const questions = [{ ...single, other: true }, { ...multiple, other: true }]
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions }, attachTo: document.body })
    const inputs = wrapper.findAll('input[type="text"]')

    await checkboxes(wrapper).at(-1)!.trigger('click')
    await nextTick()

    expect(document.activeElement).toBe(inputs[1]!.element)

    await radios(wrapper).at(-1)!.trigger('click')
    await nextTick()

    expect(document.activeElement).toBe(inputs[0]!.element)
    expect(wrapper.find('[data-question]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('sets no color and no size of its own, so each control takes the default of its theme', async () => {
    const questions = [{ ...single, other: true }, multiple]
    const wrapper = await mountSuspended(ChatQuestionnaire, { props: { questions, dismissible: true } })
    const buttons = await mountSuspended(ChatQuestionnaire, { props: { ...props, variant: 'buttons' as const, modelValue: { approach: 'Rewrite it' } } })
    const controls = [URadioGroup, UCheckboxGroup, UInput, UButton].flatMap(control => [...wrapper.findAllComponents(control), ...buttons.findAllComponents(control)] as VueWrapper[])
    const given = (control: VueWrapper) => control.props() as { color?: string, size?: string, label?: string }

    expect(controls.length).toBe(8)
    expect(controls.map(control => given(control).size)).toEqual(controls.map(() => undefined))
    // Skip and the options that are not chosen are neutral by design. Everything else is left to the theme
    expect(controls.filter(control => given(control).color !== undefined).map(control => [given(control).label, given(control).color])).toEqual([['Skip', 'neutral'], ['Smallest safe change', 'neutral'], ['One module at a time', 'neutral']])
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
