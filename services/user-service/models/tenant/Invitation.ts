const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  return sequelize.define('Invitation', {
    token: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.STRING,
      defaultValue: 'user'
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: 'pending'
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
    tableName: 'invitations',
    timestamps: true,
    createdAt: 'created_on',
    updatedAt: 'update_on'
  });
};
