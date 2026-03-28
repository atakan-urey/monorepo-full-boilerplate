'use client';

import * as React from 'react';
import {
  Controller,
  ControllerProps,
  FieldPath,
  FieldValues,
  UseFormReturn,
} from 'react-hook-form';

// ============================================
// Form Context
// ============================================

interface FormContextValue<TFieldValues extends FieldValues = FieldValues> {
  form: UseFormReturn<TFieldValues>;
}

const FormContext = React.createContext<FormContextValue | null>(null);

export function useFormContext<TFieldValues extends FieldValues>() {
  const context = React.useContext(FormContext);
  if (!context) {
    throw new Error('useFormContext must be used within a FormProvider');
  }
  return context as FormContextValue<TFieldValues>;
}

// ============================================
// Form Provider
// ============================================

interface FormProviderProps<
  TFieldValues extends FieldValues,
> extends React.ComponentPropsWithoutRef<'form'> {
  form: UseFormReturn<TFieldValues>;
  children: React.ReactNode;
}

export function FormProvider<TFieldValues extends FieldValues>({
  form,
  children,
  ...props
}: FormProviderProps<TFieldValues>) {
  return (
    <FormContext.Provider value={{ form: form as UseFormReturn<FieldValues> }}>
      <form {...props}>{children}</form>
    </FormContext.Provider>
  );
}

// ============================================
// Form Field Component
// ============================================

interface FormFieldProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends Omit<ControllerProps<TFieldValues, TName>, 'control'> {
  control?: ControllerProps<TFieldValues, TName>['control'];
}

export function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ control, ...props }: FormFieldProps<TFieldValues, TName>) {
  const { form } = useFormContext<TFieldValues>();

  return <Controller control={control ?? form.control} {...props} />;
}

// ============================================
// Form Field Context
// ============================================

interface FormFieldContextValue {
  name: string;
  id: string;
  error?: string | undefined;
  required?: boolean | undefined;
}

const FormFieldContext = React.createContext<FormFieldContextValue | null>(null);

export function useFormField() {
  const context = React.useContext(FormFieldContext);
  if (!context) {
    throw new Error('useFormField must be used within a FormFieldWrapper');
  }
  return context;
}

// ============================================
// Form Field Wrapper
// ============================================

interface FormFieldWrapperProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
  name: TName;
  children: React.ReactNode;
  required?: boolean;
}

export function FormFieldWrapper<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({ name, children, required }: FormFieldWrapperProps<TFieldValues, TName>) {
  const { form } = useFormContext<TFieldValues>();
  const error = form.formState.errors[name];
  const id = React.useId();

  const contextValue: FormFieldContextValue = {
    name,
    id: `${id}-${name}`,
    error: error?.message as string | undefined,
    required,
  };

  return <FormFieldContext.Provider value={contextValue}>{children}</FormFieldContext.Provider>;
}

// ============================================
// Form Label
// ============================================

interface FormLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export function FormLabel({
  className,
  required: propRequired,
  children,
  ...props
}: FormLabelProps) {
  const field = useFormField();
  const isRequired = propRequired ?? field.required;

  return (
    <label htmlFor={field.id} className={className} {...props}>
      {children}
      {isRequired && <span className="ml-1 text-red-500">*</span>}
    </label>
  );
}

// ============================================
// Form Error Message
// ============================================

interface FormErrorProps extends React.HTMLAttributes<HTMLParagraphElement> {}

export function FormError({ className, ...props }: FormErrorProps) {
  const field = useFormField();

  if (!field.error) {
    return null;
  }

  return (
    <p
      id={`${field.id}-error`}
      className={className ?? 'mt-1 text-sm text-red-500'}
      role="alert"
      {...props}
    >
      {field.error}
    </p>
  );
}

// ============================================
// Form Description
// ============================================

interface FormDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

export function FormDescription({ className, ...props }: FormDescriptionProps) {
  const field = useFormField();

  return (
    <p
      id={`${field.id}-description`}
      className={className ?? 'mt-1 text-sm text-gray-500'}
      {...props}
    />
  );
}
