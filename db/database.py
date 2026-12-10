import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base

sqliteNAME = 'movies.sqlite'
base_dir = os.path.dirname(os.path.realpath(__file__))
databaseURL = f'sqlite:///{os.path.join(base_dir, sqliteNAME)}'

engine = create_engine(databaseURL, echo=True)

Session = sessionmaker(bind=engine)

Base = declarative_base()