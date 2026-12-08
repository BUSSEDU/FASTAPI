import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base

# En Render se configura DATABASE_URL con la cadena de conexión de Neon.
# Si no existe (por ejemplo en tu computadora), se usa SQLite normalmente.
databaseURL = os.getenv('DATABASE_URL')

if databaseURL:
    # Neon y Render pueden entregar postgres:// o postgresql://.
    # SQLAlchemy necesita el driver psycopg (psycopg 3).
    if databaseURL.startswith('postgres://'):
        databaseURL = databaseURL.replace('postgres://', 'postgresql+psycopg://', 1)
    elif databaseURL.startswith('postgresql://'):
        databaseURL = databaseURL.replace('postgresql://', 'postgresql+psycopg://', 1)

    # prepare_threshold=None evita problemas con el pooler de Neon.
    engine = create_engine(
        databaseURL,
        echo=True,
        pool_pre_ping=True,
        connect_args={'prepare_threshold': None}
    )
else:
    sqliteNAME = 'movies.sqlite'
    base_dir = os.path.dirname(os.path.realpath(__file__))
    databaseURL = f'sqlite:///{os.path.join(base_dir, sqliteNAME)}'
    engine = create_engine(databaseURL, echo=True)

Session = sessionmaker(bind=engine)

Base = declarative_base()
