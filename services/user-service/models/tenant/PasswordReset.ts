const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('PasswordReset', {
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
      // Strict DB-level references are resolved dynamically in tenantManager!
    },
    token: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    used: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    created_by: { type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 2
    },
    updated_by: { type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 2
    },
    is_deleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }
  }, {
    tableName: 'password_resets',
    timestamps: true,
    createdAt: 'created_on',
    updatedAt: 'update_on'
  });
};
