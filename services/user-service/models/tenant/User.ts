const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('User', {
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: true
    },
    role: {
      type: DataTypes.STRING,
      defaultValue: 'user'
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: 'active'
    },
    avatar_url: {
      type: DataTypes.STRING,
      allowNull: true
    },
    created_by: { type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 2
    },
    updated_by: { type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 2
    },
      login_attempts: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  lock_until: {
    type: DataTypes.DATE,
    allowNull: true
  },
  is_deleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }
    // Notice: org_id is REMOVED! The physical database isolation guarantees the org!
  }, {
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_on',
    updatedAt: 'update_on'
  });
};
