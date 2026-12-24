import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { Mail01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldFeedback,
  FieldGroup,
  FieldLabel,
  FieldMessage,
  FieldSet,
  type FieldSize,
} from "@/components/ui/field"
import {
  Form,
  FormActions,
  FormDescription,
  FormHeader,
  FormTitle,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Textarea } from "@/components/ui/textarea"

type FormPlaygroundArgs = {
  title: string
  description: string
  size: FieldSize
  showDescriptions: boolean
  showActions: boolean
}

function FormPlayground({
  title,
  description,
  size,
  showDescriptions,
  showActions,
}: FormPlaygroundArgs) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [bio, setBio] = useState("")
  const [submitted, setSubmitted] = useState(false)

  const nameInvalid = submitted && name.trim().length < 2
  const emailInvalid = submitted && !email.includes("@")

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
  }

  const handleReset = () => {
    setName("")
    setEmail("")
    setBio("")
    setSubmitted(false)
  }

  return (
    <Form onSubmit={handleSubmit} className="max-w-md">
      <FormHeader>
        <FormTitle>{title}</FormTitle>
        {showDescriptions && <FormDescription>{description}</FormDescription>}
      </FormHeader>
      <FieldSet>
        <FieldGroup>
          <Field size={size} state={nameInvalid ? "invalid" : submitted ? "valid" : "default"}>
            <FieldLabel htmlFor="form-name" required>
              Full name
            </FieldLabel>
            {showDescriptions && (
              <FieldDescription>
                Shown on shared documents and comments.
              </FieldDescription>
            )}
            <Input
              id="form-name"
              size={size}
              validation={nameInvalid ? "invalid" : submitted ? "valid" : "default"}
              placeholder="Jane Doe"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {submitted && (
              <FieldFeedback>
                <FieldMessage messageType={nameInvalid ? "error" : "success"}>
                  {nameInvalid
                    ? "Enter at least 2 characters."
                    : "Looks good."}
                </FieldMessage>
              </FieldFeedback>
            )}
          </Field>

          <Field size={size} state={emailInvalid ? "invalid" : submitted ? "valid" : "default"}>
            <FieldLabel htmlFor="form-email" required>
              Work email
            </FieldLabel>
            {showDescriptions && (
              <FieldDescription>
                Used for Drive sync notifications.
              </FieldDescription>
            )}
            <InputGroup
              size={size}
              validation={emailInvalid ? "invalid" : submitted ? "valid" : "default"}
            >
              <InputGroupAddon align="inline-start">
                <HugeiconsIcon aria-hidden="true" icon={Mail01Icon} strokeWidth={1.75} />
              </InputGroupAddon>
              <InputGroupInput
                id="form-email"
                type="email"
                placeholder="jane@writin.app"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </InputGroup>
            {submitted && (
              <FieldFeedback>
                <FieldMessage messageType={emailInvalid ? "error" : "success"}>
                  {emailInvalid
                    ? "Please enter a valid email address."
                    : "Valid email format."}
                </FieldMessage>
              </FieldFeedback>
            )}
          </Field>

          <Field size={size}>
            <FieldLabel htmlFor="form-bio">Bio</FieldLabel>
            {showDescriptions && (
              <FieldDescription>Optional short introduction.</FieldDescription>
            )}
            <Textarea
              id="form-bio"
              size={size}
              showCount
              maxLength={120}
              placeholder="Writer & product designer..."
              value={bio}
              onChange={(event) => setBio(event.target.value)}
            />
          </Field>

          {showActions && (
            <FormActions>
              <Button type="button" variant="secondary" onClick={handleReset}>
                Reset
              </Button>
              <Button type="submit">Save profile</Button>
            </FormActions>
          )}
        </FieldGroup>
      </FieldSet>
    </Form>
  )
}

const meta = {
  title: "Components/Form",
  component: FormPlayground,
  args: {
    title: "Workspace Profile",
    description: "Manage your public profile and notification preferences.",
    size: "md",
    showDescriptions: true,
    showActions: true,
  },
  argTypes: {
    title: { control: "text" },
    description: { control: "text" },
    size: {
      control: "inline-radio",
      options: ["xs", "sm", "md", "lg"],
    },
    showDescriptions: { control: "boolean" },
    showActions: { control: "boolean" },
  },
} satisfies Meta<FormPlaygroundArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
