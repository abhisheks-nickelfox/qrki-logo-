/**
 * Field Customization System Tests
 * Tests for WidgetRegistry, Widgets, and FieldCustomizer
 */

const { AdminCore, SequelizeAdapter, WidgetRegistry, FieldCustomizer, widgets } = require('../src');
const { Sequelize, DataTypes } = require('sequelize');

describe('NodeForge Admin - Field Customization System', () => {
  let sequelize;
  let admin;
  let Product;

  beforeAll(async () => {
    // Setup in-memory database
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: ':memory:',
      logging: false
    });

    // Define test model
    Product = sequelize.define('Product', {
      name: DataTypes.STRING,
      description: DataTypes.TEXT,
      price: DataTypes.FLOAT,
      category: DataTypes.STRING,
      inStock: DataTypes.BOOLEAN,
      releaseDate: DataTypes.DATE
    });

    await sequelize.sync();

    // Initialize admin
    admin = new AdminCore();
    const adapter = new SequelizeAdapter(sequelize);
    admin.init(adapter);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('WidgetRegistry', () => {
    let registry;

    beforeEach(() => {
      registry = new WidgetRegistry();
    });

    test('should have built-in widgets registered', () => {
      expect(registry.has('text')).toBe(true);
      expect(registry.has('textarea')).toBe(true);
      expect(registry.has('select')).toBe(true);
      expect(registry.has('checkbox')).toBe(true);
      expect(registry.has('date')).toBe(true);
    });

    test('should register custom widget', () => {
      const customWidget = {
        render: () => ({ type: 'custom' }),
        validate: () => ({ valid: true, errors: [] })
      };

      registry.register('custom', customWidget);
      expect(registry.has('custom')).toBe(true);
    });

    test('should get widget by name', () => {
      const widget = registry.get('text');
      expect(widget).toBeDefined();
      expect(typeof widget.render).toBe('function');
      expect(typeof widget.validate).toBe('function');
    });

    test('should throw on unknown widget', () => {
      expect(() => {
        registry.get('unknown');
      }).toThrow('Unknown widget');
    });

    test('should get all widget names', () => {
      const names = registry.getAll();
      expect(names).toContain('text');
      expect(names).toContain('textarea');
      expect(names).toContain('select');
    });

    test('should unregister widget', () => {
      const customWidget = {
        render: () => ({ type: 'custom' }),
        validate: () => ({ valid: true, errors: [] })
      };

      registry.register('custom', customWidget);
      expect(registry.has('custom')).toBe(true);

      registry.unregister('custom');
      expect(registry.has('custom')).toBe(false);
    });

    test('should validate widget structure', () => {
      expect(() => {
        registry.register('invalid', {});
      }).toThrow('must have a render function');

      expect(() => {
        registry.register('invalid', {
          render: () => {}
        });
      }).toThrow('must have a validate function');
    });

    test('should validate widget options', () => {
      const result = registry.validateOptions('text', {
        maxLength: 100,
        placeholder: 'Enter text'
      });

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should reject invalid widget options', () => {
      const result = registry.validateOptions('text', {
        maxLength: 'invalid',
        unknownOption: 'value'
      });

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('TextWidget', () => {
    const TextWidget = widgets.TextWidget;

    test('should render text input', () => {
      const rendered = TextWidget.render('name', 'John', {
        placeholder: 'Enter name',
        maxLength: 50
      });

      expect(rendered.type).toBe('text');
      expect(rendered.name).toBe('name');
      expect(rendered.value).toBe('John');
      expect(rendered.placeholder).toBe('Enter name');
      expect(rendered.maxLength).toBe(50);
    });

    test('should validate required field', () => {
      const result = TextWidget.validate('', { required: true });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('This field is required');
    });

    test('should validate min length', () => {
      const result = TextWidget.validate('ab', { minLength: 3 });
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('at least 3 characters');
    });

    test('should validate max length', () => {
      const result = TextWidget.validate('abcdefghij', { maxLength: 5 });
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('at most 5 characters');
    });

    test('should validate pattern', () => {
      const result = TextWidget.validate('abc', {
        pattern: '^[0-9]+$',
        patternMessage: 'Must be numeric'
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Must be numeric');
    });

    test('should normalize value', () => {
      const normalized = TextWidget.normalize('  Hello  ', { trim: true });
      expect(normalized).toBe('Hello');
    });

    test('should transform to uppercase', () => {
      const normalized = TextWidget.normalize('hello', { transform: 'uppercase' });
      expect(normalized).toBe('HELLO');
    });

    test('should transform to lowercase', () => {
      const normalized = TextWidget.normalize('HELLO', { transform: 'lowercase' });
      expect(normalized).toBe('hello');
    });
  });

  describe('TextareaWidget', () => {
    const TextareaWidget = widgets.TextareaWidget;

    test('should render textarea', () => {
      const rendered = TextareaWidget.render('description', 'Long text', {
        rows: 10,
        maxLength: 500
      });

      expect(rendered.type).toBe('textarea');
      expect(rendered.name).toBe('description');
      expect(rendered.value).toBe('Long text');
      expect(rendered.rows).toBe(10);
      expect(rendered.maxLength).toBe(500);
    });

    test('should validate required field', () => {
      const result = TextareaWidget.validate('', { required: true });
      expect(result.valid).toBe(false);
    });

    test('should validate max length', () => {
      const result = TextareaWidget.validate('a'.repeat(100), { maxLength: 50 });
      expect(result.valid).toBe(false);
    });
  });

  describe('SelectWidget', () => {
    const SelectWidget = widgets.SelectWidget;

    test('should render select', () => {
      const choices = [
        { value: 'a', label: 'Option A' },
        { value: 'b', label: 'Option B' }
      ];

      const rendered = SelectWidget.render('category', 'a', { choices });

      expect(rendered.type).toBe('select');
      expect(rendered.name).toBe('category');
      expect(rendered.value).toBe('a');
      expect(rendered.choices).toEqual(choices);
    });

    test('should validate required field', () => {
      const result = SelectWidget.validate(null, { required: true });
      expect(result.valid).toBe(false);
    });

    test('should validate choice', () => {
      const choices = ['a', 'b', 'c'];
      const result = SelectWidget.validate('d', { choices });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid choice');
    });

    test('should validate multiple select', () => {
      const choices = ['a', 'b', 'c'];
      const result = SelectWidget.validate(['a', 'b'], {
        choices,
        multiple: true
      });

      expect(result.valid).toBe(true);
    });

    test('should normalize multiple select', () => {
      const normalized = SelectWidget.normalize('a', { multiple: true });
      expect(normalized).toEqual(['a']);
    });
  });

  describe('CheckboxWidget', () => {
    const CheckboxWidget = widgets.CheckboxWidget;

    test('should render checkbox', () => {
      const rendered = CheckboxWidget.render('inStock', true, {
        label: 'In Stock'
      });

      expect(rendered.type).toBe('checkbox');
      expect(rendered.name).toBe('inStock');
      expect(rendered.checked).toBe(true);
      expect(rendered.label).toBe('In Stock');
    });

    test('should validate required checkbox', () => {
      const result = CheckboxWidget.validate(false, { required: true });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('This field must be checked');
    });

    test('should normalize to boolean', () => {
      expect(CheckboxWidget.normalize('true')).toBe(true);
      expect(CheckboxWidget.normalize('false')).toBe(false);
      expect(CheckboxWidget.normalize(1)).toBe(true);
      expect(CheckboxWidget.normalize(0)).toBe(false);
      expect(CheckboxWidget.normalize(null)).toBe(false);
    });
  });

  describe('DateWidget', () => {
    const DateWidget = widgets.DateWidget;

    test('should render date input', () => {
      const date = new Date('2024-01-15');
      const rendered = DateWidget.render('releaseDate', date, {
        min: '2024-01-01',
        max: '2024-12-31'
      });

      expect(rendered.type).toBe('date');
      expect(rendered.name).toBe('releaseDate');
      expect(rendered.value).toBe('2024-01-15');
      expect(rendered.min).toBe('2024-01-01');
      expect(rendered.max).toBe('2024-12-31');
    });

    test('should validate required date', () => {
      const result = DateWidget.validate(null, { required: true });
      expect(result.valid).toBe(false);
    });

    test('should validate invalid date', () => {
      const result = DateWidget.validate('invalid-date');
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid date');
    });

    test('should validate min date', () => {
      const result = DateWidget.validate('2024-01-01', { min: '2024-01-15' });
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('on or after');
    });

    test('should validate max date', () => {
      const result = DateWidget.validate('2024-12-31', { max: '2024-12-15' });
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('on or before');
    });

    test('should normalize to Date object', () => {
      const normalized = DateWidget.normalize('2024-01-15');
      expect(normalized).toBeInstanceOf(Date);
      expect(normalized.toISOString().split('T')[0]).toBe('2024-01-15');
    });
  });

  describe('FieldCustomizer', () => {
    let fieldCustomizer;
    let configManager;
    let widgetRegistry;

    beforeEach(() => {
      widgetRegistry = admin.get('widgetRegistry');
      configManager = admin.get('configManager');
      fieldCustomizer = admin.get('fieldCustomizer');
    });

    test('should get field configuration', () => {
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { maxLength: 100 }
          }
        }
      });

      const fieldConfig = fieldCustomizer.getFieldConfig('Product', 'name');
      expect(fieldConfig.widget).toBe('text');
      expect(fieldConfig.options.maxLength).toBe(100);
    });

    test('should default to text widget', () => {
      const fieldConfig = fieldCustomizer.getFieldConfig('Product', 'unknownField');
      expect(fieldConfig.widget).toBe('text');
    });

    test('should render field', () => {
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { maxLength: 100, placeholder: 'Product name' }
          }
        }
      });

      const rendered = fieldCustomizer.renderField('Product', 'name', 'Test Product');

      expect(rendered.type).toBe('text');
      expect(rendered.name).toBe('name');
      expect(rendered.value).toBe('Test Product');
      expect(rendered.maxLength).toBe(100);
      expect(rendered.placeholder).toBe('Product name');
      expect(rendered.widget).toBe('text');
    });

    test('should validate field', () => {
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { required: true, minLength: 3 }
          }
        }
      });

      const result = fieldCustomizer.validateField('Product', 'name', 'ab');
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('should normalize field', () => {
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { trim: true, transform: 'uppercase' }
          }
        }
      });

      const normalized = fieldCustomizer.normalizeField('Product', 'name', '  hello  ');
      expect(normalized).toBe('HELLO');
    });

    test('should render all fields', () => {
      configManager.setConfig('Product', {
        fields: {
          name: { widget: 'text' },
          description: { widget: 'textarea' },
          inStock: { widget: 'checkbox' }
        },
        hiddenFields: ['id']
      });

      const metadata = {
        fields: [
          { name: 'id' },
          { name: 'name' },
          { name: 'description' },
          { name: 'inStock' }
        ]
      };

      const data = {
        id: 1,
        name: 'Product',
        description: 'Description',
        inStock: true
      };

      const rendered = fieldCustomizer.renderAllFields('Product', data, metadata);

      expect(rendered.length).toBe(3); // id is hidden
      expect(rendered.find(f => f.name === 'name')).toBeDefined();
      expect(rendered.find(f => f.name === 'description')).toBeDefined();
      expect(rendered.find(f => f.name === 'inStock')).toBeDefined();
    });

    test('should validate all fields', () => {
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { required: true }
          },
          price: {
            widget: 'text',
            options: { required: true }
          }
        }
      });

      const result = fieldCustomizer.validateAllFields('Product', {
        name: '',
        price: '10.99'
      });

      expect(result.valid).toBe(false);
      expect(result.errors.name).toBeDefined();
      expect(result.errors.price).toBeUndefined();
    });

    test('should normalize all fields', () => {
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { trim: true }
          },
          inStock: {
            widget: 'checkbox'
          }
        }
      });

      const normalized = fieldCustomizer.normalizeAllFields('Product', {
        name: '  Product  ',
        inStock: 'true'
      });

      expect(normalized.name).toBe('Product');
      expect(normalized.inStock).toBe(true);
    });

    test('should generate label from field name', () => {
      const rendered = fieldCustomizer.renderField('Product', 'productName', 'Test');
      expect(rendered.label).toBe('Product Name');
    });

    test('should use custom label from config', () => {
      configManager.setConfig('Product', {
        labels: {
          fields: {
            name: 'Product Name'
          }
        }
      });

      const rendered = fieldCustomizer.renderField('Product', 'name', 'Test');
      expect(rendered.label).toBe('Product Name');
    });

    test('should throw on invalid widget options', () => {
      configManager.setConfig('Product', {
        fields: {
          name: {
            widget: 'text',
            options: { maxLength: 'invalid' }
          }
        }
      });

      expect(() => {
        fieldCustomizer.renderField('Product', 'name', 'Test');
      }).toThrow('Invalid widget options');
    });
  });

  describe('Integration with AdminCore', () => {
    test('should access field customizer from admin', () => {
      const fieldCustomizer = admin.get('fieldCustomizer');
      expect(fieldCustomizer).toBeInstanceOf(FieldCustomizer);
    });

    test('should access widget registry from admin', () => {
      const widgetRegistry = admin.get('widgetRegistry');
      expect(widgetRegistry).toBeInstanceOf(WidgetRegistry);
    });

    test('should register custom widget', () => {
      const widgetRegistry = admin.get('widgetRegistry');
      
      const customWidget = {
        render: (fieldName, value) => ({
          type: 'custom',
          name: fieldName,
          value: value
        }),
        validate: () => ({ valid: true, errors: [] })
      };

      widgetRegistry.register('custom', customWidget);
      expect(widgetRegistry.has('custom')).toBe(true);
    });

    test('should use custom widget in field customizer', () => {
      const widgetRegistry = admin.get('widgetRegistry');
      const fieldCustomizer = admin.get('fieldCustomizer');
      const configManager = admin.get('configManager');

      const customWidget = {
        render: (fieldName, value) => ({
          type: 'custom',
          name: fieldName,
          value: value
        }),
        validate: () => ({ valid: true, errors: [] })
      };

      widgetRegistry.register('custom', customWidget);

      configManager.setConfig('Product', {
        fields: {
          customField: {
            widget: 'custom'
          }
        }
      });

      const rendered = fieldCustomizer.renderField('Product', 'customField', 'test');
      expect(rendered.type).toBe('custom');
    });
  });
});
