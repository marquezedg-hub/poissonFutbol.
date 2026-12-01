versiones_experimentales/motor_poisson_futbol_v1_1 (1).py

VERSION = "Poisson Experimental 1.1 - momios con push"
MAX_GOLES = 10


def pedir_texto(mensaje):
    while True:
        valor = input(mensaje).strip()
        if valor:
            return valor
        print("Escribe un valor para continuar.")


def pedir_numero(mensaje):
    while True:
        try:
            return float(input(mensaje).strip().replace(",", "."))
        except ValueError:
            print("Dato no valido. Escribe un numero, por ejemplo 2.50.")


def pedir_entero(mensaje):
    while True:
        try:
            valor = int(input(mensaje).strip())
            if valor > 0:
                return valor
            print("Debe ser mayor que cero.")
        except ValueError:
            print("Escribe un numero entero.")


def poisson(k, lam):
    return (lam ** k) * math.exp(-lam) / math.factorial(k)


def porcentaje(p):
    return f"{p * 100:.2f}%"


def momio_justo(p):
    return f"{1 / p:.2f}" if p > 0 else "No disponible"


def mostrar_linea_total(matriz, linea):
    p_over = p_under = p_push = 0.0
    for i in range(MAX_GOLES + 1):
        for j in range(MAX_GOLES + 1):
            goles = i + j
            p = matriz[i][j]
            if goles > linea:
                p_over += p
            elif goles < linea:
                p_under += p
            else:
                p_push += p

    # Momio justo condicionado a que la apuesta tenga resultado:
    # se excluye el push y cualquier cola fuera de la matriz 0-10.
    p_resuelta = p_over + p_under
    momio_over = p_resuelta / p_over if p_over > 0 else 0
    momio_under = p_resuelta / p_under if p_under > 0 else 0

    print(
        f"Linea {linea:>3}: Over {porcentaje(p_over)} "
        f"(momio justo {momio_justo(1 / momio_over) if momio_over > 0 else 'No disponible'}) | "
        f"Under {porcentaje(p_under)} "
        f"(momio justo {momio_justo(1 / momio_under) if momio_under > 0 else 'No disponible'}) | "
        f"Push {porcentaje(p_push)}"
    )


def main():
    print("=" * 62)
    print(" MOTOR DE ANALISIS DE FUTBOL - DISTRIBUCION DE POISSON")
    print(VERSION)
    print("Las formulas originales se mantienen sin modificaciones.")
    print("=" * 62)

    local = pedir_texto("Equipo local: ")
    visita = pedir_texto("Equipo visitante: ")

    print("\n--- DATOS DEL EQUIPO LOCAL (PARTIDOS EN CASA) ---")
    pj_local_casa = pedir_entero("Partidos jugados en casa: ")
    gf_local_casa = pedir_numero("Goles anotados en casa: ")
    gc_local_casa = pedir_numero("Goles recibidos en casa: ")

    print("\n--- DATOS DEL EQUIPO VISITANTE (PARTIDOS FUERA) ---")
    pj_visita_fuera = pedir_entero("Partidos jugados fuera: ")
    gf_visita_fuera = pedir_numero("Goles anotados fuera: ")
    gc_visita_fuera = pedir_numero("Goles recibidos fuera: ")

    print("\n--- PROMEDIOS DE GOLES DE LA LIGA ---")
    prom_local_liga = pedir_numero("Promedio de goles del equipo local en liga: ")
    prom_visita_liga = pedir_numero("Promedio de goles del equipo visitante en liga: ")

    if min(gf_local_casa, gc_local_casa, gf_visita_fuera, gc_visita_fuera,
           prom_local_liga, prom_visita_liga) < 0:
        print("Error: los goles y promedios no pueden ser negativos.")
        return
    if prom_local_liga == 0 or prom_visita_liga == 0:
        print("Error: los promedios de liga deben ser mayores que cero.")
        return

    # 1. Promedios individuales
    prom_gf_local = gf_local_casa / pj_local_casa
    prom_gc_local = gc_local_casa / pj_local_casa
    prom_gf_visita = gf_visita_fuera / pj_visita_fuera
    prom_gc_visita = gc_visita_fuera / pj_visita_fuera

    # 2. Fuerzas contra medias de liga (definiciones originales)
    FAL = prom_gf_local / prom_local_liga
    FDL = prom_gc_local / prom_visita_liga
    FAV = prom_gf_visita / prom_visita_liga
    FDV = prom_gc_visita / prom_local_liga

    # 3. Goles esperados (lambda)
    lambda_local = FAL * FDV * prom_local_liga
    lambda_visita = FAV * FDL * prom_visita_liga
    lambda_total = lambda_local + lambda_visita

    print("\n--- PROMEDIOS Y FUERZAS ---")
    print(f"Promedio GF local casa:       {prom_gf_local:.3f}")
    print(f"Promedio GC local casa:       {prom_gc_local:.3f}")
    print(f"Promedio GF visitante fuera:  {prom_gf_visita:.3f}")
    print(f"Promedio GC visitante fuera:  {prom_gc_visita:.3f}")
    print(f"FAL: {FAL:.3f} | FDL: {FDL:.3f}")
    print(f"FAV: {FAV:.3f} | FDV: {FDV:.3f}")

    print("\n--- GOLES ESPERADOS ---")
    print(f"Lambda local ({local}):      {lambda_local:.3f}")
    print(f"Lambda visitante ({visita}): {lambda_visita:.3f}")
    print(f"Lambda total:                 {lambda_total:.3f}")

    # 4. Distribucion Poisson por equipo de 0 a 10 goles
    p_local = [poisson(k, lambda_local) for k in range(MAX_GOLES + 1)]
    p_visita = [poisson(k, lambda_visita) for k in range(MAX_GOLES + 1)]

    print("\n--- PROBABILIDAD DE GOLES POR EQUIPO (0 A 10) ---")
    print(f"{'Goles':<8}{local[:20]:>20}{visita[:20]:>20}")
    for k in range(MAX_GOLES + 1):
        print(f"{k:<8}{porcentaje(p_local[k]):>20}{porcentaje(p_visita[k]):>20}")

    # 5. Matriz de marcadores exactos
    matriz = [[p_local[i] * p_visita[j] for j in range(MAX_GOLES + 1)]
              for i in range(MAX_GOLES + 1)]
    cobertura = sum(sum(fila) for fila in matriz)
    p_local_gana = sum(matriz[i][j] for i in range(11) for j in range(11) if i > j)
    p_empate = sum(matriz[i][j] for i in range(11) for j in range(11) if i == j)
    p_visita_gana = sum(matriz[i][j] for i in range(11) for j in range(11) if i < j)
    p_btts_si = sum(matriz[i][j] for i in range(1, 11) for j in range(1, 11))
    p_btts_no = sum(matriz[i][j] for i in range(11) for j in range(11)
                    if i == 0 or j == 0)

    print("\n--- MERCADO 1X2 (MATRIZ 0-10) ---")
    for nombre, prob in [(f"Gana {local}", p_local_gana),
                         ("Empate", p_empate),
                         (f"Gana {visita}", p_visita_gana)]:
        print(f"{nombre}: {porcentaje(prob)} | Momio justo: {momio_justo(prob)}")

    print("\n--- AMBOS EQUIPOS ANOTAN (MATRIZ 0-10) ---")
    print(f"Si:  {porcentaje(p_btts_si)} | Momio justo: {momio_justo(p_btts_si)}")
    print(f"No:  {porcentaje(p_btts_no)} | Momio justo: {momio_justo(p_btts_no)}")

    print("\n--- OVER / UNDER (MATRIZ 0-10) ---")
    for linea in [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]:
        mostrar_linea_total(matriz, linea)

    print("\n--- 10 MARCADORES EXACTOS MAS PROBABLES ---")
    marcadores = []
    for i in range(11):
        for j in range(11):
            marcadores.append((matriz[i][j], i, j))
    marcadores.sort(reverse=True)
    for prob, i, j in marcadores[:10]:
        print(f"{local} {i} - {j} {visita}: {porcentaje(prob)}")

    print("\n--- COBERTURA DE LA MATRIZ ---")
    print(f"Cobertura acumulada 0-10: {porcentaje(cobertura)}")
    print(f"Cola residual no incluida: {porcentaje(max(0.0, 1 - cobertura))}")
    print("\nNota: los mercados 1X2, BTTS y Over/Under se calculan con la matriz 0-10.")
    print("La cola residual se muestra por separado; no se redistribuye.")
    print("El modelo no modifica sus formulas.")


if __name__ == "__main__":
    main()
