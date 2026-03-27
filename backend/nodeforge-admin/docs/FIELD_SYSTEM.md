# NodeForge Admin - Field System Documentation

## Overview

The field system provides dynamic form generation, validation, and rendering based on model schemas. It includes a widget registry, field customization, and extensible widget system.

## Architecture

```
Model Schema → Field Customizer → Widget Registry → UI Rendering
```

## 1. Field Types and Widgets

### Core Field Types
- **String Fields**: text, textarea, email, url, password
- **Number Fields**: integer, float, currency, percentage
- **Date Fields**: date, datetime, time
- **Boolean Fields**: checkbox, toggle, switch
- **Selection Fields**: select, radio, multiselect
- **Relation Fields**: foreign key, many-to-many
- **File Fields**: upload, image, document
- **JSON Fields**: json editor, key-value pairs

## 2. WidgetRegistry (`src/fields/WidgetRegistry.js`)

### Purpose
Central registry for all UI widgets with dynamic registration and resolution capabilities.

### Key Responsibilities
- Widget registration and management
- Widget resolution by field type
- Custom widget support
- Widget configuration validation

### Implementation Details

```javascript
class WidgetRegistry {
  constructor() {
    this.widgets = new Map();
    this.defaultWidgets = new Map();
    this.setupDefaultWidgets();
  }

  setupDefaultWidgets() {
    // Text widgets
    this.register('text', TextWidget);
    this.register('textarea', TextareaWidget);
    this.register('email', TextWidget, { type: 'email' });
    this.register('password', TextWidget, { type: 'password' });
    this.register('url', TextWidget, { type: 'url' });
    
    // Number widgets
    this.register('number', TextWidget, { type: 'number' });
    this.register('integer', TextWidget, { type: 'number', step: 1 });
    this.register('float', TextWidget, { type: 'number', step: 0.01 });
    
    // Date widgets
    this.register('date', DateWidget, { type: 'date' });
    this.register('datetime', DateWidget, { type: 'datetime-local' });
    this.register('time', DateWidget, { type: 'time' });
    
    // Boolean widgets
    this.register('checkbox', CheckboxWidget);
    this.register('toggle', CheckboxWidget, { style: 'toggle' });
    
    // Selection widgets
    this.register('select', SelectWidget);
    this.register('radio', SelectWidget, { style: 'radio' });
    this.register('multiselect', SelectWidget, { multiple: true });
  }
}
```
  register(name, widgetClass, defaultOptions = {}) {
    this.widgets.set(name, {
      class: widgetClass,
      defaultOptions,
      name
    });
  }

  resolve(fieldType, options = {}) {
    const widget = this.widgets.get(fieldType);
    if (!widget) {
      throw new Error(`Widget '${fieldType}' not found`);
    }

    return {
      class: widget.class,
      options: { ...widget.defaultOptions, ...options }
    };
  }

  getAvailableWidgets() {
    return Array.from(this.widgets.keys());
  }

  hasWidget(name) {
    return this.widgets.has(name);
  }
}
```

## 3. Widget Implementations

### TextWidget (`src/fields/widgets/TextWidget.js`)

```javascript
class TextWidget {
  constructor(options = {}) {
    this.options = {
      type: 'text',
      placeholder: '',
      maxLength: null,
      minLength: null,
      pattern: null,
      readonly: false,
      disabled: false,
      autocomplete: 'off',
      ...options
    };
  }

  render(field, value, context = {}) {
    const attributes = {
      type: this.options.type,
      name: field.name,
      id: field.id || field.name,
      value: value || '',
      placeholder: this.options.placeholder || field.label,
      className: this.buildClassName(field, context),
      ...this.buildValidationAttributes(field)
    };

    if (this.options.maxLength) {
      attributes.maxLength = this.options.maxLength;
    }

    if (this.options.minLength) {
      attributes.minLength = this.options.minLength;
    }

    if (this.options.pattern) {
      attributes.pattern = this.options.pattern;
    }

    if (this.options.readonly || field.readonly) {
      attributes.readOnly = true;
    }

    if (this.options.disabled || field.disabled) {
      attributes.disabled = true;
    }

    return this.createElement('input', attributes);
  }

  buildClassName(field, context) {
    const classes = ['form-input'];
    
    if (field.required) {
      classes.push('required');
    }
    
    if (context.errors && context.errors[field.name]) {
      classes.push('error');
    }
    
    if (this.options.className) {
      classes.push(this.options.className);
    }
    
    return classes.join(' ');
  }

  buildValidationAttributes(field) {
    const attributes = {};
    
    if (field.required) {
      attributes.required = true;
    }
    
    if (field.validation) {
      if (field.validation.min !== undefined) {
        attributes.min = field.validation.min;
      }
      
      if (field.validation.max !== undefined) {
        attributes.max = field.validation.max;
      }
      
      if (field.validation.step !== undefined) {
        attributes.step = field.validation.step;
      }
    }
    
    return attributes;
  }

  createElement(tag, attributes) {
    // This would be implemented differently for different UI frameworks
    // React example:
    return React.createElement(tag, attributes);
  }

  validate(value, field) {
    const errors = [];
    
    if (field.required && (!value || value.trim() === '')) {
      errors.push('This field is required');
    }
    
    if (value && this.options.minLength && value.length < this.options.minLength) {
      errors.push(`Must be at least ${this.options.minLength} characters`);
    }
    
    if (value && this.options.maxLength && value.length > this.options.maxLength) {
      errors.push(`Must be no more than ${this.options.maxLength} characters`);
    }
    
    if (value && this.options.pattern && !new RegExp(this.options.pattern).test(value)) {
      errors.push('Invalid format');
    }
    
    return errors;
  }
}
```

### SelectWidget (`src/fields/widgets/SelectWidget.js`)

```javascript
class SelectWidget {
  constructor(options = {}) {
    this.options = {
      multiple: false,
      style: 'select', // 'select', 'radio', 'checkbox'
      placeholder: 'Select an option',
      searchable: false,
      clearable: true,
      optionValue: 'value',
      optionLabel: 'label',
      ...options
    };
  }

  render(field, value, context = {}) {
    const options = this.resolveOptions(field, context);
    
    switch (this.options.style) {
      case 'radio':
        return this.renderRadio(field, value, options, context);
      case 'checkbox':
        return this.renderCheckbox(field, value, options, context);
      default:
        return this.renderSelect(field, value, options, context);
    }
  }

  renderSelect(field, value, options, context) {
    const attributes = {
      name: field.name,
      id: field.id || field.name,
      className: this.buildClassName(field, context),
      multiple: this.options.multiple
    };

    if (field.required) {
      attributes.required = true;
    }

    if (field.disabled) {
      attributes.disabled = true;
    }

    const optionElements = options.map(option => 
      this.createElement('option', {
        value: option[this.options.optionValue],
        selected: this.isSelected(value, option[this.options.optionValue])
      }, option[this.options.optionLabel])
    );

    if (!field.required && !this.options.multiple) {
      optionElements.unshift(
        this.createElement('option', { value: '' }, this.options.placeholder)
      );
    }

    return this.createElement('select', attributes, optionElements);
  }

  renderRadio(field, value, options, context) {
    const radioButtons = options.map((option, index) => {
      const radioId = `${field.name}_${index}`;
      
      return this.createElement('div', { className: 'radio-option' }, [
        this.createElement('input', {
          type: 'radio',
          name: field.name,
          id: radioId,
          value: option[this.options.optionValue],
          checked: value === option[this.options.optionValue]
        }),
        this.createElement('label', { htmlFor: radioId }, option[this.options.optionLabel])
      ]);
    });

    return this.createElement('div', { className: 'radio-group' }, radioButtons);
  }

  resolveOptions(field, context) {
    if (field.options) {
      return field.options;
    }

    if (field.enum) {
      return field.enum.map(value => ({
        value: value,
        label: this.formatEnumLabel(value)
      }));
    }

    if (field.foreignKey && context.relatedData) {
      const relatedData = context.relatedData[field.foreignKey.model];
      return relatedData.map(record => ({
        value: record.id,
        label: record.name || record.title || record.email || `${field.foreignKey.model} #${record.id}`
      }));
    }

    return [];
  }

  formatEnumLabel(value) {
    return value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  isSelected(currentValue, optionValue) {
    if (this.options.multiple && Array.isArray(currentValue)) {
      return currentValue.includes(optionValue);
    }
    
    return currentValue === optionValue;
  }
}
```

### DateWidget (`src/fields/widgets/DateWidget.js`)

```javascript
class DateWidget {
  constructor(options = {}) {
    this.options = {
      type: 'date', // 'date', 'datetime-local', 'time'
      format: null, // Custom format string
      minDate: null,
      maxDate: null,
      showTime: false,
      timezone: 'local',
      ...options
    };
  }

  render(field, value, context = {}) {
    const formattedValue = this.formatValue(value);
    
    const attributes = {
      type: this.options.type,
      name: field.name,
      id: field.id || field.name,
      value: formattedValue,
      className: this.buildClassName(field, context)
    };

    if (this.options.minDate) {
      attributes.min = this.formatValue(this.options.minDate);
    }

    if (this.options.maxDate) {
      attributes.max = this.formatValue(this.options.maxDate);
    }

    if (field.required) {
      attributes.required = true;
    }

    if (field.disabled) {
      attributes.disabled = true;
    }

    return this.createElement('input', attributes);
  }

  formatValue(value) {
    if (!value) {
      return '';
    }

    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return '';
    }

    switch (this.options.type) {
      case 'date':
        return date.toISOString().split('T')[0];
      case 'datetime-local':
        return date.toISOString().slice(0, 16);
      case 'time':
        return date.toTimeString().slice(0, 5);
      default:
        return date.toISOString();
    }
  }

  parseValue(value) {
    if (!value) {
      return null;
    }

    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  validate(value, field) {
    const errors = [];
    
    if (field.required && !value) {
      errors.push('This field is required');
    }

    if (value) {
      const date = this.parseValue(value);
      
      if (!date) {
        errors.push('Invalid date format');
        return errors;
      }

      if (this.options.minDate && date < new Date(this.options.minDate)) {
        errors.push(`Date must be after ${this.options.minDate}`);
      }

      if (this.options.maxDate && date > new Date(this.options.maxDate)) {
        errors.push(`Date must be before ${this.options.maxDate}`);
      }
    }

    return errors;
  }
}
```

## 4. FieldCustomizer (`src/fields/FieldCustomizer.js`)

### Purpose
Allows runtime customization of field properties, widgets, and validation rules.

```javascript
class FieldCustomizer {
  constructor() {
    this.customizations = new Map();
    this.globalCustomizations = new Map();
  }

  customize(modelField, customization) {
    // modelField format: "ModelName.fieldName"
    this.customizations.set(modelField, customization);
  }

  customizeGlobal(fieldType, customization) {
    // Apply to all fields of a specific type
    this.globalCustomizations.set(fieldType, customization);
  }

  applyCustomizations(model, field) {
    const key = `${model}.${field.name}`;
    let customized = { ...field };

    // Apply global customizations first
    const globalCustomization = this.globalCustomizations.get(field.type);
    if (globalCustomization) {
      customized = { ...customized, ...globalCustomization };
    }

    // Apply specific customizations
    const specificCustomization = this.customizations.get(key);
    if (specificCustomization) {
      customized = { ...customized, ...specificCustomization };
    }

    return customized;
  }

  removeCustomization(modelField) {
    this.customizations.delete(modelField);
  }

  clearCustomizations() {
    this.customizations.clear();
    this.globalCustomizations.clear();
  }
}
```

## 5. Field Configuration Schema

### Complete Field Configuration

```javascript
{
  // Basic properties
  name: 'fieldName',              // Field name (required)
  type: 'string',                 // Field type (required)
  label: 'Field Label',           // Display label
  description: 'Field description', // Help text
  
  // Validation
  required: true,                 // Required field
  validation: {
    minLength: 2,                 // Minimum length
    maxLength: 100,               // Maximum length
    min: 0,                       // Minimum value (numbers)
    max: 1000,                    // Maximum value (numbers)
    pattern: /^[A-Z]+$/,          // Regex pattern
    custom: async (value) => {    // Custom validator
      // Return error message or null
    }
  },
  
  // Widget configuration
  widget: 'text',                 // Widget type
  widgetOptions: {
    placeholder: 'Enter value',   // Widget-specific options
    autocomplete: 'off',
    className: 'custom-class'
  },
  
  // Display options
  display: {
    list: true,                   // Show in list view
    detail: true,                 // Show in detail view
    form: true,                   // Show in form
    readonly: false,              // Read-only field
    hidden: false                 // Hidden field
  },
  
  // Permissions
  permissions: {
    read: ['user', 'admin'],      // Who can read
    write: ['admin'],             // Who can write
    required: ['admin']           // Who must fill (overrides required)
  },
  
  // Relationship configuration (for foreign keys)
  foreignKey: {
    model: 'User',                // Related model
    field: 'id',                  // Related field
    display: 'name',              // Display field
    searchFields: ['name', 'email'] // Searchable fields
  },
  
  // Options for select fields
  options: [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' }
  ],
  
  // Enum values
  enum: ['PENDING', 'APPROVED', 'REJECTED'],
  
  // Default value
  defaultValue: null,
  
  // Formatting
  format: {
    display: (value) => value,    // Display formatter
    input: (value) => value,      // Input formatter
    export: (value) => value      // Export formatter
  },
  
  // Conditional display
  conditional: {
    field: 'type',                // Condition field
    value: 'premium',             // Condition value
    operator: 'eq'                // Condition operator
  }
}
```

## 6. Custom Widget Development

### Creating a Custom Widget

```javascript
class CustomWidget {
  constructor(options = {}) {
    this.options = {
      // Default options
      ...options
    };
  }

  render(field, value, context = {}) {
    // Render the widget
    return this.createElement('div', {
      className: 'custom-widget'
    }, 'Custom widget content');
  }

  validate(value, field) {
    // Custom validation logic
    const errors = [];
    
    if (field.required && !value) {
      errors.push('This field is required');
    }
    
    return errors;
  }

  formatValue(value) {
    // Format value for display
    return value;
  }

  parseValue(value) {
    // Parse value from input
    return value;
  }

  getDefaultValue() {
    // Return default value
    return null;
  }

  // Framework-specific methods
  createElement(tag, attributes, children) {
    // Implementation depends on UI framework
  }
}

// Register the custom widget
widgetRegistry.register('custom', CustomWidget);
```

This field system documentation provides comprehensive coverage of the dynamic form generation and widget system in NodeForge Admin.