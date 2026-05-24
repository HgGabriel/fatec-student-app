require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const mongoose = require('mongoose');

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('✅ Conectado ao MongoDB');

    const result = await mongoose.connection.db.collection('studyplans').deleteMany({});
    console.log(`✅ Deletado: ${result.deletedCount} documents de studyplans`);

    await mongoose.disconnect();
    console.log('✅ Desconectado');
  } catch (err) {
    console.error('❌ Erro:', err.message);
    process.exit(1);
  }
})();
