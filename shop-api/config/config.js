require('dotenv').config();

module.exports = {
  development: {
    use_env_variable: 'DB_URL',
    dialect: 'postgres',
    logging: false // Changes to true if you want to see SQL queries in the terminal
  },
  test: {
    use_env_variable: 'DB_URL',
    dialect: 'postgres'
  },
  production: {
    use_env_variable: 'DB_URL',
    dialect: 'postgres',
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    }
  }
};