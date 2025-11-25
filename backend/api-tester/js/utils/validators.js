/**
 * Validation utilities for form inputs
 */

/**
 * Validates a Brazilian CPF number
 * @param {string} cpf - CPF to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function validateCPF(cpf) {
  if (!cpf) return false;
  
  // Remove non-numeric characters
  cpf = cpf.replace(/[^\d]/g, '');
  
  // Check if has 11 digits
  if (cpf.length !== 11) return false;
  
  // Check if all digits are the same (invalid CPF)
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  
  // Validate first check digit
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let checkDigit = 11 - (sum % 11);
  if (checkDigit >= 10) checkDigit = 0;
  if (checkDigit !== parseInt(cpf.charAt(9))) return false;
  
  // Validate second check digit
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i)) * (11 - i);
  }
  checkDigit = 11 - (sum % 11);
  if (checkDigit >= 10) checkDigit = 0;
  if (checkDigit !== parseInt(cpf.charAt(10))) return false;
  
  return true;
}

/**
 * Validates an email address
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid, false otherwise
 */
function validateEmail(email) {
  if (!email) return false;
  
  // RFC 5322 compliant email regex (simplified)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validates that a field is not empty
 * @param {any} value - Value to validate
 * @param {string} fieldName - Name of the field for error message
 * @returns {object} - { valid: boolean, message: string }
 */
function validateRequired(value, fieldName) {
  const valid = value !== null && value !== undefined && value !== '';
  return {
    valid,
    message: valid ? '' : `${fieldName} é obrigatório`
  };
}

/**
 * Validates that a number is within a range
 * @param {number} value - Value to validate
 * @param {number} min - Minimum value (inclusive)
 * @param {number} max - Maximum value (inclusive)
 * @returns {object} - { valid: boolean, message: string }
 */
function validateNumber(value, min, max) {
  const num = parseFloat(value);
  
  if (isNaN(num)) {
    return {
      valid: false,
      message: 'Valor deve ser um número válido'
    };
  }
  
  if (min !== undefined && num < min) {
    return {
      valid: false,
      message: `Valor deve ser maior ou igual a ${min}`
    };
  }
  
  if (max !== undefined && num > max) {
    return {
      valid: false,
      message: `Valor deve ser menor ou igual a ${max}`
    };
  }
  
  return {
    valid: true,
    message: ''
  };
}

/**
 * Validates a date string
 * @param {string} date - Date string to validate (YYYY-MM-DD or ISO format)
 * @returns {object} - { valid: boolean, message: string }
 */
function validateDate(date) {
  if (!date) {
    return {
      valid: false,
      message: 'Data é obrigatória'
    };
  }
  
  const dateObj = new Date(date);
  
  if (isNaN(dateObj.getTime())) {
    return {
      valid: false,
      message: 'Data inválida'
    };
  }
  
  return {
    valid: true,
    message: ''
  };
}

/**
 * Validates a form based on validation rules
 * @param {object} formData - Form data to validate
 * @param {object} rules - Validation rules { fieldName: { required: bool, type: string, min: number, max: number } }
 * @returns {object} - { valid: boolean, errors: object }
 */
function validateForm(formData, rules) {
  const errors = {};
  let valid = true;
  
  for (const [field, rule] of Object.entries(rules)) {
    const value = formData[field];
    
    // Check required
    if (rule.required) {
      const result = validateRequired(value, field);
      if (!result.valid) {
        errors[field] = result.message;
        valid = false;
        continue;
      }
    }
    
    // Skip other validations if value is empty and not required
    if (!value && !rule.required) continue;
    
    // Check type-specific validations
    if (rule.type === 'email') {
      if (!validateEmail(value)) {
        errors[field] = 'Email inválido';
        valid = false;
      }
    } else if (rule.type === 'cpf') {
      if (!validateCPF(value)) {
        errors[field] = 'CPF inválido';
        valid = false;
      }
    } else if (rule.type === 'number') {
      const result = validateNumber(value, rule.min, rule.max);
      if (!result.valid) {
        errors[field] = result.message;
        valid = false;
      }
    } else if (rule.type === 'date') {
      const result = validateDate(value);
      if (!result.valid) {
        errors[field] = result.message;
        valid = false;
      }
    }
  }
  
  return { valid, errors };
}
