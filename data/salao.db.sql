BEGIN TRANSACTION;
CREATE TABLE IF NOT EXISTS "agendamentos" (
	"id"	INTEGER,
	"cliente_id"	INTEGER,
	"prof_id"	INTEGER,
	"servico_id"	INTEGER,
	"data_hora"	DATETIME,
	PRIMARY KEY("id" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "clientes" (
	"id"	INTEGER,
	"nome"	TEXT,
	"cpf"	TEXT,
	"whatsapp"	TEXT,
	"data_nascimento"	DATE,
	PRIMARY KEY("id" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "configuracao_salao" (
	"id"	INTEGER,
	"razao_social"	TEXT,
	"nome_fantasia"	TEXT,
	"cnpj_cpf"	TEXT,
	"endereco"	TEXT,
	"whatsapp"	TEXT,
	PRIMARY KEY("id")
);
CREATE TABLE IF NOT EXISTS "financeiro" (
	"id"	INTEGER,
	"tipo"	TEXT,
	"valor"	REAL,
	"data_prevista"	DATE,
	"status"	TEXT DEFAULT 'Pendente',
	PRIMARY KEY("id" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "profissionais" (
	"id"	INTEGER,
	"nome"	TEXT,
	"cpf"	TEXT,
	"whatsapp"	TEXT,
	"endereco"	TEXT,
	PRIMARY KEY("id" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "servicos" (
	"id"	INTEGER,
	"grupo"	TEXT,
	"descricao"	TEXT,
	"tempo_padrao"	INTEGER,
	"valor"	REAL,
	PRIMARY KEY("id" AUTOINCREMENT)
);
COMMIT;