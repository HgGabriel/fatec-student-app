/**
 * Formatting utilities for displaying data
 */

/**
 * Formats a CPF number with standard Brazilian formatting
 * @param {string} cpf - CPF to format
 * @returns {string} - Formatted CPF (XXX.XXX.XXX-XX)
 */
function formatCPF(cpf) {
  if (!cpf) return '';
  
  // Remove non-numeric characters
  cpf = cpf.replace(/[^\d]/g, '');
  
  // Apply formatting
  if (cpf.length === 11) {
    return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  
  return cpf;
}

/**
 * Formats a date for display
 * @param {string|Date} date - Date to format
 * @param {string} format - Format type: 'short' (DD/MM/YYYY), 'long' (DD de MMM de YYYY), 'iso' (YYYY-MM-DD)
 * @returns {string} - Formatted date
 */
function formatDate(date, format = 'short') {
  if (!date) return '';
  
  const dateObj = new Date(date);
  
  if (isNaN(dateObj.getTime())) return 'Data inválida';
  
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  
  if (format === 'short') {
    return `${day}/${month}/${year}`;
  } else if (format === 'iso') {
    return `${year}-${month}-${day}`;
  } else if (format === 'long') {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return `${day} de ${months[dateObj.getMonth()]} de ${year}`;
  }
  
  return `${day}/${month}/${year}`;
}

/**
 * Formats a grade/score for display
 * @param {number} grade - Grade to format
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {string} - Formatted grade
 */
function formatGrade(grade, decimals = 1) {
  if (grade === null || grade === undefined) return '-';
  
  const num = parseFloat(grade);
  
  if (isNaN(num)) return '-';
  
  return num.toFixed(decimals);
}

/**
 * Formats a JSON object for display with indentation and syntax highlighting
 * @param {object} obj - Object to format
 * @param {number} indent - Number of spaces for indentation (default: 2)
 * @returns {string} - Formatted JSON string with HTML for syntax highlighting
 */
function formatJSON(obj, indent = 2) {
  if (!obj) return '';
  
  try {
    const jsonString = JSON.stringify(obj, null, indent);
    
    // Add syntax highlighting with HTML
    return jsonString
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
        let cls = 'json-number';
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = 'json-key';
          } else {
            cls = 'json-string';
          }
        } else if (/true|false/.test(match)) {
          cls = 'json-boolean';
        } else if (/null/.test(match)) {
          cls = 'json-null';
        }
        return `<span class="${cls}">${match}</span>`;
      });
  } catch (error) {
    return String(obj);
  }
}

/**
 * Truncates text to a maximum length with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} - Truncated text
 */
function truncateText(text, maxLength) {
  if (!text) return '';
  
  if (text.length <= maxLength) return text;
  
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Formats a percentage value
 * @param {number} value - Value to format (0-100 or 0-1)
 * @param {boolean} isDecimal - Whether the value is in decimal format (0-1)
 * @returns {string} - Formatted percentage
 */
function formatPercentage(value, isDecimal = false) {
  if (value === null || value === undefined) return '-';
  
  const num = parseFloat(value);
  
  if (isNaN(num)) return '-';
  
  const percentage = isDecimal ? num * 100 : num;
  
  return `${percentage.toFixed(1)}%`;
}

/**
 * Formats a phone number (Brazilian format)
 * @param {string} phone - Phone number to format
 * @returns {string} - Formatted phone number
 */
function formatPhone(phone) {
  if (!phone) return '';
  
  // Remove non-numeric characters
  phone = phone.replace(/[^\d]/g, '');
  
  // Apply formatting based on length
  if (phone.length === 11) {
    // Mobile: (XX) XXXXX-XXXX
    return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  } else if (phone.length === 10) {
    // Landline: (XX) XXXX-XXXX
    return phone.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  
  return phone;
}
