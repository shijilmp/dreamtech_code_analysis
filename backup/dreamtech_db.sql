-- MySQL dump 10.13  Distrib 8.0.44, for Win64 (x86_64)
--
-- Host: localhost    Database: dreamtech_db
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `attendance`
--

DROP TABLE IF EXISTS `attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendance` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `date` date DEFAULT NULL,
  `check_in` time DEFAULT NULL,
  `check_out` time DEFAULT NULL,
  `status` enum('Present','Absent','Leave','Half-day') DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_attendance` (`user_id`,`date`),
  CONSTRAINT `attendance_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=88 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance`
--

LOCK TABLES `attendance` WRITE;
/*!40000 ALTER TABLE `attendance` DISABLE KEYS */;
INSERT INTO `attendance` VALUES (1,7,'2025-12-18','23:41:42','23:41:45','Present'),(3,8,'2025-12-18','11:09:18','22:44:53','Present'),(11,7,'2025-12-19','20:48:54','20:48:58','Present'),(12,8,'2025-12-19','20:49:26','20:49:28','Present'),(13,7,'2025-12-20','00:24:16','23:26:24','Present'),(16,9,'2025-12-20','00:25:33','17:06:00','Present'),(18,11,'2025-12-21','23:52:54','23:52:58','Present'),(20,10,'2025-12-21','14:22:40','17:35:40','Present'),(39,1,'2025-12-23',NULL,NULL,'Leave'),(40,7,'2025-12-23','23:01:15','23:01:16','Present'),(41,11,'2025-12-26',NULL,NULL,'Absent'),(42,10,'2025-12-27',NULL,NULL,'Leave'),(43,8,'2025-12-24',NULL,NULL,'Leave'),(44,11,'2025-12-31',NULL,NULL,'Leave'),(45,9,'2025-12-31',NULL,NULL,'Leave'),(47,11,'2026-01-03',NULL,NULL,'Leave'),(48,8,'2026-01-01','06:00:00','17:00:00','Leave'),(50,9,'2026-01-20','09:00:00','17:00:00','Absent'),(53,11,'2026-01-31',NULL,NULL,'Leave'),(55,8,'2025-12-21','22:13:07','22:13:09','Present'),(59,7,'2025-12-21','22:25:32','22:25:35','Present'),(60,7,'2025-12-27','08:12:00','17:40:00','Leave'),(63,11,'2025-12-28',NULL,NULL,'Leave'),(65,11,'2026-02-18','02:02:00','05:23:00','Present'),(68,11,'2026-02-17',NULL,NULL,'Leave'),(72,7,'2025-12-03',NULL,NULL,'Leave'),(73,7,'2026-01-03',NULL,NULL,'Absent'),(75,11,'2026-01-05',NULL,NULL,'Leave'),(78,8,'2025-12-23','19:56:38','19:56:39','Present');
/*!40000 ALTER TABLE `attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `expenses`
--

DROP TABLE IF EXISTS `expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expenses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(100) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `category` varchar(50) DEFAULT NULL,
  `expense_date` date DEFAULT NULL,
  `bill` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expenses`
--

LOCK TABLES `expenses` WRITE;
/*!40000 ALTER TABLE `expenses` DISABLE KEYS */;
/*!40000 ALTER TABLE `expenses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory`
--

DROP TABLE IF EXISTS `inventory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory` (
  `id` int NOT NULL AUTO_INCREMENT,
  `item_name` varchar(100) DEFAULT NULL,
  `quantity` int DEFAULT NULL,
  `unit` varchar(20) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory`
--

LOCK TABLES `inventory` WRITE;
/*!40000 ALTER TABLE `inventory` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `role` enum('admin','employee') DEFAULT 'employee',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Admin','admin@dreamtech.com','$2b$10$gV6huD2I13rxTQ7YTdkHfOgRIkZh2s5RGTzt52CzHW6ACxomQBYaq','admin','2025-12-18 13:43:29'),(7,'LINCY XAVIOR','emp1@dreamtech.com','$2b$10$C9vnRsatCLwatdutLxvZfu4AHpL08TXIDRv75QJim6N3F87t8iKvm','employee','2025-12-18 15:59:05'),(8,'MIDHINA K','emp2@dreamtech.com','$2b$10$C9vnRsatCLwatdutLxvZfu4AHpL08TXIDRv75QJim6N3F87t8iKvm','employee','2025-12-18 15:59:05'),(9,'NELSON','emp3@dreamtech.com','$2b$10$C9vnRsatCLwatdutLxvZfu4AHpL08TXIDRv75QJim6N3F87t8iKvm','employee','2025-12-18 15:59:05'),(10,'ULLAS MANIYAN','emp4@dreamtech.com','$2b$10$C9vnRsatCLwatdutLxvZfu4AHpL08TXIDRv75QJim6N3F87t8iKvm','employee','2025-12-18 15:59:05'),(11,'KANNAN','emp5@dreamtech.com','$2b$10$C9vnRsatCLwatdutLxvZfu4AHpL08TXIDRv75QJim6N3F87t8iKvm','employee','2025-12-18 15:59:05');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-24 15:24:16
