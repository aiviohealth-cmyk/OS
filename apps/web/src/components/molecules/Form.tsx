import React from 'react'

interface FormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void | Promise<void>
  isSubmitting?: boolean
}

export const Form = React.forwardRef<HTMLFormElement, FormProps>(
  ({ children, isSubmitting, className, ...props }, ref) => {
    return (
      <form
        ref={ref}
        className={`space-y-4 ${className || ''}`}
        {...props}
      >
        {children}
      </form>
    )
  }
)

Form.displayName = 'Form'
