/**
 * Name Formatting Utilities
 * Converts names between different cases for file and variable naming
 */

/**
 * Convert string to PascalCase
 * Examples: "order" -> "Order", "product-category" -> "ProductCategory"
 */
function toPascalCase(str) {
  return str
    .replace(/[-_\s]+(.)?/g, (_, char) => char ? char.toUpperCase() : '')
    .replace(/^(.)/, (char) => char.toUpperCase());
}

/**
 * Convert string to kebab-case
 * Examples: "Order" -> "order", "ProductCategory" -> "product-category"
 */
function toKebabCase(str) {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

/**
 * Convert string to camelCase
 * Examples: "Order" -> "order", "ProductCategory" -> "productCategory"
 */
function toCamelCase(str) {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

/**
 * Convert string to snake_case
 * Examples: "Order" -> "order", "ProductCategory" -> "product_category"
 */
function toSnakeCase(str) {
  return str
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase();
}

/**
 * Simple pluralization
 * Examples: "order" -> "orders", "category" -> "categories"
 */
function pluralize(str) {
  if (str.endsWith('y')) {
    return str.slice(0, -1) + 'ies';
  }
  if (str.endsWith('s') || str.endsWith('x') || str.endsWith('ch') || str.endsWith('sh')) {
    return str + 'es';
  }
  return str + 's';
}

module.exports = {
  toPascalCase,
  toKebabCase,
  toCamelCase,
  toSnakeCase,
  pluralize
};
