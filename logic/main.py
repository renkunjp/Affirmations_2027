import os
import random

x = os.listdir()

for i in x:
    if i.endswith(".txt"):
        affir_file = i

with open(affir_file, encoding="utf-8") as file:
    affir_list = [i.strip().rstrip(",") for i in file if i.strip()]

rand_idx = random.randint(0, len(affir_list) - 1)

rand_affir = affir_list[rand_idx]

print(rand_affir)