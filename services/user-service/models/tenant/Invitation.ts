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
    }
  }, {
    tableName: 'invitations',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });
};
