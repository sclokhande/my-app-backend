import { Op } from 'sequelize';

export interface FilterItem {
  column: string;
  operator: 'Eq' | 'Like' | 'Gt' | 'Lt' | 'Ge' | 'Le' | 'Ne';
  value: any;
}

export interface QueryPayload {
  page?: number | string;
  limit?: number | string;
  search?: string;
  filters?: FilterItem[] | string[];
  sortColumn?: string;
  sortOrder?: 'ASC' | 'DESC';
}

const operatorMap: any = {
  'Eq': Op.eq,
  'Like': Op.iLike,
  'Gt': Op.gt,
  'Lt': Op.lt,
  'Ge': Op.gte,
  'Le': Op.lte,
  'Ne': Op.ne
};

/**
 * Parses a filter string like "name Eq 'John'" or "id Eq 5"
 */
const parseFilterString = (filterStr: string): FilterItem | null => {
  const regex = /^(\w+)\s+(Eq|Like|Gt|Lt|Ge|Le|Ne)\s+(.*)$/i;
  const match = filterStr.match(regex);
  if (match) {
    let value: any = match[3].trim();
    // Remove quotes if present
    if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) {
      value = value.substring(1, value.length - 1);
    } else {
      // Try to parse as number
      if (!isNaN(value) && value !== '') {
        value = Number(value);
      }
    }
    return {
      column: match[1],
      operator: match[2].charAt(0).toUpperCase() + match[2].slice(1).toLowerCase() as any,
      value
    };
  }
  return null;
};

export const applyQuery = (model: any, payload: QueryPayload, baseWhere: any = {}) => {
  const page = Number(payload.page) || 1;
  const limit = Number(payload.limit) || 10;
  const { search, filters, sortColumn, sortOrder = 'DESC' } = payload;
  
  const where: any = { ...baseWhere };
  
  // 1. Common Search
  if (search) {
    const searchableFields = Object.keys(model.rawAttributes).filter(key => {
      const attr = model.rawAttributes[key];
      // Check if it's a string/text type
      return attr.type && (attr.type.constructor.name === 'STRING' || attr.type.constructor.name === 'TEXT');
    });
    
    if (searchableFields.length > 0) {
      where[Op.or] = searchableFields.map(field => ({
        [field]: { [Op.iLike]: `%${search}%` }
      }));
    }
  }
  
  // 2. Column Filters
  if (filters && Array.isArray(filters)) {
    filters.forEach(item => {
      let parsedItem: FilterItem | null = null;
      if (typeof item === 'string') {
        parsedItem = parseFilterString(item);
      } else {
        parsedItem = item;
      }

      if (parsedItem && model.rawAttributes[parsedItem.column]) {
        const { column, operator, value } = parsedItem;
        const sequelizeOp = operatorMap[operator] || Op.eq;
        const finalValue = operator === 'Like' ? `%${value}%` : value;
        
        if (!where[column]) {
          where[column] = { [sequelizeOp]: finalValue };
        } else {
          // Merge with existing column filter if necessary
          if (typeof where[column] === 'object' && !Array.isArray(where[column])) {
             where[column][sequelizeOp] = finalValue;
          } else {
             where[column] = { [Op.and]: [where[column], { [sequelizeOp]: finalValue }] };
          }
        }
      }
    });
  }
  
  const offset = (page - 1) * limit;
  
  const order: any = [];
  if (sortColumn && model.rawAttributes[sortColumn]) {
    order.push([sortColumn, sortOrder]);
  } else if (model.rawAttributes['createdAt']) {
    order.push(['createdAt', 'DESC']);
  } else if (model.rawAttributes['created_at']) {
    order.push(['created_at', 'DESC']);
  }
  
  return {
    where,
    limit,
    offset,
    order
  };
};
